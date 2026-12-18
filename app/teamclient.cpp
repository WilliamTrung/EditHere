#include "teamclient.h"
#include <QJsonArray>
#include <QJsonDocument>
#include <QNetworkAccessManager>
#include <QNetworkReply>
#include <QNetworkRequest>
#include <QTimer>
#include <QUrl>
namespace h2d {
namespace {
QString mimeForFile(const QString &name) {
    if (name.endsWith(".png", Qt::CaseInsensitive))
        return QStringLiteral("image/png");
    if (name.endsWith(".jpg", Qt::CaseInsensitive) || name.endsWith(".jpeg", Qt::CaseInsensitive))
        return QStringLiteral("image/jpeg");
    if (name.endsWith(".webp", Qt::CaseInsensitive))
        return QStringLiteral("image/webp");
    if (name.endsWith(".gif", Qt::CaseInsensitive))
        return QStringLiteral("image/gif");
    if (name.endsWith(".bmp", Qt::CaseInsensitive))
        return QStringLiteral("image/bmp");
    return QStringLiteral("application/octet-stream");
}
QString dataUrl(const QString &mime, const QByteArray &bytes) {
    return QStringLiteral("data:") + mime + QStringLiteral(";base64,") + QString::fromLatin1(bytes.toBase64());
}
void inlineFileDescriptors(QJsonObject &object, const QMap<QString, QByteArray> &files) {
    const auto mode = object.value(QStringLiteral("mode")).toString();
    if (mode == QStringLiteral("file")) {
        const auto file = object.value(QStringLiteral("file")).toString();
        if (files.contains(file)) {
            object.insert(QStringLiteral("mode"), QStringLiteral("embedded"));
            object.insert(QStringLiteral("dataUrl"), dataUrl(mimeForFile(file), files.value(file)));
            object.remove(QStringLiteral("file"));
        }
    }
    for (auto it = object.begin(); it != object.end(); ++it) {
        if (it.value().isObject()) {
            auto nested = it.value().toObject();
            inlineFileDescriptors(nested, files);
            object[it.key()] = nested;
        } else if (it.value().isArray()) {
            auto array = it.value().toArray();
            for (int i = 0; i < array.size(); ++i) {
                if (!array.at(i).isObject())
                    continue;
                auto nested = array.at(i).toObject();
                inlineFileDescriptors(nested, files);
                array[i] = nested;
            }
            object[it.key()] = array;
        }
    }
}
QString teamFailureMessage(QNetworkReply *reply) {
    const auto status = reply->attribute(QNetworkRequest::HttpStatusCodeAttribute).toInt();
    if (status == 401)
        return QStringLiteral("Team key rejected");
    if (status == 413)
        return QStringLiteral("Too large");
    if (reply->error() != QNetworkReply::NoError)
        return QStringLiteral("Cannot reach team server");
    return QStringLiteral("Cannot reach team server");
}
} // namespace
bool validTeamServerUrl(const QString &url) {
    const QUrl parsed(url.trimmed());
    if (!parsed.isValid())
        return false;
    const auto scheme = parsed.scheme().toLower();
    if (scheme != QStringLiteral("http") && scheme != QStringLiteral("https"))
        return false;
    return !parsed.host().isEmpty();
}
QString captureTitleFromBundle(const FeedbackBundle &bundle) {
    const auto root = QJsonDocument::fromJson(bundle.json).object();
    if (root.contains(QStringLiteral("capture")))
        return root.value(QStringLiteral("capture")).toObject().value(QStringLiteral("windowTitle")).toString();
    if (root.contains(QStringLiteral("pages"))) {
        for (const auto &page : root.value(QStringLiteral("pages")).toArray()) {
            const auto title = page.toObject().value(QStringLiteral("feedback")).toObject()
                                   .value(QStringLiteral("capture"))
                                   .toObject()
                                   .value(QStringLiteral("windowTitle"))
                                   .toString();
            if (!title.isEmpty())
                return title;
        }
    }
    if (root.contains(QStringLiteral("frames"))) {
        for (const auto &frame : root.value(QStringLiteral("frames")).toArray()) {
            const auto title = frame.toObject().value(QStringLiteral("feedback")).toObject()
                                   .value(QStringLiteral("capture"))
                                   .toObject()
                                   .value(QStringLiteral("windowTitle"))
                                   .toString();
            if (!title.isEmpty())
                return title;
        }
    }
    return {};
}
QString teamSourcePageUrl(const QString &captureTitle) {
    QString source = QStringLiteral("EditHere desktop %1 (team build)").arg(QStringLiteral(EDITHERE_VERSION));
    if (!captureTitle.isEmpty())
        source += QStringLiteral(" · ") + captureTitle;
    return source;
}
QJsonObject buildTeamPayload(const FeedbackBundle &bundle, const QString &author, const QString &title,
                             const QString &source, const QString &project, const QString &screen) {
    auto feedback = QJsonDocument::fromJson(bundle.json).object();
    inlineFileDescriptors(feedback, bundle.files);
    QJsonArray annotated;
    if (!bundle.previewFile.isEmpty() && bundle.previewFile.endsWith(QStringLiteral(".png"), Qt::CaseInsensitive) &&
        bundle.files.contains(bundle.previewFile)) {
        annotated.append(QJsonObject{{QStringLiteral("id"), QStringLiteral("preview")},
                                     {QStringLiteral("index"), 1},
                                     {QStringLiteral("name"), bundle.previewFile},
                                     {QStringLiteral("dataUrl"),
                                      dataUrl(QStringLiteral("image/png"), bundle.files.value(bundle.previewFile))}});
    }
    QJsonObject payload{{QStringLiteral("author"), author},
                        {QStringLiteral("title"), title},
                        {QStringLiteral("pageUrl"), source},
                        {QStringLiteral("feedback"), feedback},
                        {QStringLiteral("annotated"), annotated}};
    if (!project.isEmpty())
        payload.insert(QStringLiteral("project"), project);
    if (!screen.isEmpty())
        payload.insert(QStringLiteral("screen"), screen);
    return payload;
}
TeamClient::TeamClient(QObject *parent) : QObject(parent), network_(new QNetworkAccessManager(this)) {}
void TeamClient::setServerUrl(const QString &url) {
    serverUrl_ = url.trimmed();
}
void TeamClient::setTeamKey(const QString &key) {
    teamKey_ = key;
}
void TeamClient::send(const QJsonObject &payload) {
    QUrl endpoint(serverUrl_.trimmed());
    QString path = endpoint.path();
    if (!path.endsWith(QLatin1Char('/')))
        path += QLatin1Char('/');
    path += QStringLiteral("api/feedback");
    endpoint.setPath(path);
    send(payload, endpoint);
}
void TeamClient::fetchProjects() {
    QUrl endpoint(serverUrl_.trimmed());
    QString path = endpoint.path();
    if (!path.endsWith(QLatin1Char('/')))
        path += QLatin1Char('/');
    path += QStringLiteral("api/projects");
    endpoint.setPath(path);
    fetchProjects(endpoint);
}
void TeamClient::fetchProjects(const QUrl &endpoint) {
    QNetworkRequest request(endpoint);
    if (!teamKey_.isEmpty())
        request.setRawHeader("X-Team-Key", teamKey_.toUtf8());
    request.setTransferTimeout(60000);
    auto *reply = network_->get(request);
    reply->setProperty("teamRequest", QStringLiteral("projects"));
    connect(reply, &QNetworkReply::finished, this, [this, reply] { finishReply(reply); });
}
void TeamClient::send(const QJsonObject &payload, const QUrl &endpoint) {
    QNetworkRequest request(endpoint);
    request.setHeader(QNetworkRequest::ContentTypeHeader, QStringLiteral("application/json"));
    if (!teamKey_.isEmpty())
        request.setRawHeader("X-Team-Key", teamKey_.toUtf8());
    request.setTransferTimeout(60000);
    auto *reply = network_->post(request, QJsonDocument(payload).toJson(QJsonDocument::Compact));
    reply->setProperty("teamRequest", QStringLiteral("feedback"));
    auto *timer = new QTimer(reply);
    timer->setSingleShot(true);
    timer->setInterval(60000);
    connect(timer, &QTimer::timeout, reply, [reply] {
        if (!reply->isFinished())
            reply->abort();
    });
    connect(reply, &QNetworkReply::finished, this, [this, reply] { finishReply(reply); });
    timer->start();
}
void TeamClient::finishReply(QNetworkReply *reply) {
    reply->deleteLater();
    const auto status = reply->attribute(QNetworkRequest::HttpStatusCodeAttribute).toInt();
    if (reply->error() != QNetworkReply::NoError || status < 200 || status >= 300) {
        emit failed(teamFailureMessage(reply));
        return;
    }
    const auto body = QJsonDocument::fromJson(reply->readAll()).object();
    if (reply->property("teamRequest").toString() == QLatin1String("projects")) {
        emit projectsFetched(body.value(QStringLiteral("items")).toArray());
        return;
    }
    const auto id = body.value(QStringLiteral("id")).toString();
    const int notes = body.value(QStringLiteral("summary")).toObject().value(QStringLiteral("annotations")).toInt();
    if (id.isEmpty()) {
        emit failed(QStringLiteral("Cannot reach team server"));
        return;
    }
    emit sent(id, notes);
}
} // namespace h2d