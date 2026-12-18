#include "feedback_test_helpers.h"
#include "model.h"
#include "settings.h"
#include "teamclient.h"
#include <QJsonArray>
#include <QJsonDocument>
#include <QSignalSpy>
#include <QTcpServer>
#include <QTcpSocket>
#include <QTemporaryDir>
#include <QTest>
using namespace h2d;

class FakeTeamApi : public QObject {
  public:
    QTcpServer server;
    QByteArray response = R"({"id":"20251218-120000-abc123","summary":{"annotations":2}})";
    QByteArray projectsResponse = R"({"items":[{"id":"hub","name":"Hub","description":"","screens":["Login"]}]})";
    int status = 201;
    QList<QByteArray> paths;
    QList<QMap<QByteArray, QByteArray>> headers;
    QList<QJsonObject> bodies;
    explicit FakeTeamApi(QObject *parent = nullptr) : QObject(parent) {
        QVERIFY(server.listen(QHostAddress::LocalHost, 0));
        connect(&server, &QTcpServer::newConnection, this, [this] {
            while (server.hasPendingConnections()) {
                auto *socket = server.nextPendingConnection();
                auto buffer = std::make_shared<QByteArray>();
                auto handled = std::make_shared<bool>(false);
                connect(socket, &QTcpSocket::readyRead, this, [this, socket, buffer, handled] {
                    *buffer += socket->readAll();
                    if (*handled)
                        return;
                    const int boundary = buffer->indexOf("\r\n\r\n");
                    if (boundary < 0)
                        return;
                    QMap<QByteArray, QByteArray> values;
                    const auto lines = buffer->left(boundary).split('\n');
                    for (qsizetype i = 1; i < lines.size(); ++i) {
                        const auto line = lines[i].trimmed();
                        const auto colon = line.indexOf(':');
                        if (colon > 0)
                            values[line.left(colon).toLower()] = line.mid(colon + 1).trimmed();
                    }
                    const auto length = values.value("content-length").toLongLong();
                    if (buffer->size() < boundary + 4 + length)
                        return;
                    *handled = true;
                    paths.append(lines.first().split(' ').value(1));
                    headers.append(values);
                    const QByteArray requestBody = length > 0 ? buffer->mid(boundary + 4, length) : QByteArray();
                    if (!requestBody.isEmpty())
                        bodies.append(QJsonDocument::fromJson(requestBody).object());
                    else
                        bodies.append(QJsonObject());
                    const auto path = paths.last();
                    const auto body = path.contains("/api/projects") ? projectsResponse : response;
                    const auto head = QByteArray("HTTP/1.1 ") + QByteArray::number(status) + " Test\r\n"
                                      + "Content-Type: application/json\r\nContent-Length: "
                                      + QByteArray::number(body.size()) + "\r\nConnection: close\r\n\r\n";
                    socket->write(head + body);
                    socket->disconnectFromHost();
                });
                connect(socket, &QTcpSocket::disconnected, socket, &QObject::deleteLater);
            }
        });
    }
    QUrl feedbackUrl() const {
        return QUrl(QStringLiteral("http://127.0.0.1:%1/api/feedback").arg(server.serverPort()));
    }
    QUrl projectsUrl() const {
        return QUrl(QStringLiteral("http://127.0.0.1:%1/api/projects").arg(server.serverPort()));
    }
};

class TeamTests : public QObject {
    Q_OBJECT
  private slots:
    void urlValidation() {
        QVERIFY(validTeamServerUrl(QStringLiteral("https://edithere.williamthanhtrung.id.vn")));
        QVERIFY(validTeamServerUrl(QStringLiteral("http://localhost:8080")));
        QVERIFY(!validTeamServerUrl(QStringLiteral("ftp://example.com")));
        QVERIFY(!validTeamServerUrl(QStringLiteral("https://")));
        QVERIFY(!validTeamServerUrl(QStringLiteral("not a url")));
    }
    void payloadEmbedsFilesAndPreview() {
        auto doc = fromImage(exampleImage(), "file", "Team payload");
        Note note;
        note.point = {12, 18};
        note.comment = "Adjust spacing";
        doc.notes = {note};
        FeedbackExportOptions options;
        options.mode = ImageExportMode::File;
        options.preview = true;
        options.imageFile = QStringLiteral("feedback.png");
        const auto bundle = buildFeedbackBundle(doc, options);
        const auto payload = buildTeamPayload(bundle, QStringLiteral("Alice"), QStringLiteral("Login"),
                                              QStringLiteral("EditHere desktop 0.14.23 (team build)"));
        QCOMPARE(payload.value(QStringLiteral("author")).toString(), QStringLiteral("Alice"));
        QCOMPARE(payload.value(QStringLiteral("title")).toString(), QStringLiteral("Login"));
        QCOMPARE(payload.value(QStringLiteral("pageUrl")).toString(),
                 QStringLiteral("EditHere desktop 0.14.23 (team build)"));
        const auto feedback = payload.value(QStringLiteral("feedback")).toObject();
        const auto image = feedback.value(QStringLiteral("image")).toObject();
        QCOMPARE(image.value(QStringLiteral("mode")).toString(), QStringLiteral("embedded"));
        QVERIFY(image.value(QStringLiteral("dataUrl")).toString().startsWith(QStringLiteral("data:image/png;base64,")));
        QVERIFY(!image.contains(QStringLiteral("file")));
        const auto annotated = payload.value(QStringLiteral("annotated")).toArray();
        QCOMPARE(annotated.size(), 1);
        QCOMPARE(annotated.first().toObject().value(QStringLiteral("id")).toString(), QStringLiteral("preview"));
        QVERIFY(annotated.first().toObject().value(QStringLiteral("dataUrl")).toString().startsWith(
            QStringLiteral("data:image/png;base64,")));
    }
    void payloadIncludesProjectAndScreen() {
        auto doc = fromImage(exampleImage(), "file", "Project payload");
        const auto bundle = buildFeedbackBundle(doc, {});
        const auto payload = buildTeamPayload(bundle, QStringLiteral("Alice"), QStringLiteral("Title"),
                                              QStringLiteral("source"), QStringLiteral("my-app"),
                                              QStringLiteral("Settings"));
        QCOMPARE(payload.value(QStringLiteral("project")).toString(), QStringLiteral("my-app"));
        QCOMPARE(payload.value(QStringLiteral("screen")).toString(), QStringLiteral("Settings"));
    }
    void settingsRoundTrip() {
        QTemporaryDir dir;
        const auto path = dir.filePath(QStringLiteral("settings.ini"));
        auto settings = defaultSettings();
        settings.teamAuthor = QStringLiteral("Tester");
        settings.teamKey = QStringLiteral("secret-key");
        settings.teamAutoSend = true;
        settings.teamServerUrl = QStringLiteral("https://team.example.test");
        settings.teamProject = QStringLiteral("demo");
        QString error;
        QVERIFY2(saveSettings(settings, &error, path), qPrintable(error));
        const auto restored = loadSettings(path);
        QCOMPARE(restored.teamAuthor, settings.teamAuthor);
        QCOMPARE(restored.teamKey, settings.teamKey);
        QCOMPARE(restored.teamAutoSend, settings.teamAutoSend);
        QCOMPARE(restored.teamServerUrl, settings.teamServerUrl);
        QCOMPARE(restored.teamProject, settings.teamProject);
        QVERIFY(!restored.checkUpdatesOnStartup);
    }
    void fetchProjectsSuccess() {
        FakeTeamApi api;
        TeamClient client;
        QSignalSpy fetched(&client, &TeamClient::projectsFetched);
        QSignalSpy failed(&client, &TeamClient::failed);
        client.setTeamKey(QStringLiteral("k"));
        client.fetchProjects(api.projectsUrl());
        QTRY_COMPARE(fetched.size(), 1);
        const auto items = fetched.first().first().toJsonArray();
        QCOMPARE(items.size(), 1);
        QCOMPARE(items.first().toObject().value(QStringLiteral("id")).toString(), QStringLiteral("hub"));
        QCOMPARE(failed.size(), 0);
        QCOMPARE(api.paths.size(), 1);
        QCOMPARE(api.paths.first(), QByteArray("/api/projects"));
        QCOMPARE(api.headers.first().value("x-team-key"), QByteArray("k"));
    }
    void clientSuccess() {
        FakeTeamApi api;
        TeamClient client;
        QSignalSpy sent(&client, &TeamClient::sent);
        QSignalSpy failed(&client, &TeamClient::failed);
        client.setTeamKey(QStringLiteral("k"));
        client.send(QJsonObject{{QStringLiteral("author"), QStringLiteral("Bob")},
                                {QStringLiteral("title"), QString()},
                                {QStringLiteral("pageUrl"), QString()},
                                {QStringLiteral("feedback"), QJsonObject()},
                                {QStringLiteral("annotated"), QJsonArray()}},
                    api.feedbackUrl());
        QTRY_COMPARE(sent.size(), 1);
        QCOMPARE(sent.first().first().toString(), QStringLiteral("20251218-120000-abc123"));
        QCOMPARE(sent.first().last().toInt(), 2);
        QCOMPARE(failed.size(), 0);
        QCOMPARE(api.paths.size(), 1);
        QCOMPARE(api.paths.first(), QByteArray("/api/feedback"));
        QCOMPARE(api.headers.first().value("x-team-key"), QByteArray("k"));
    }
    void clientRejectsKey() {
        FakeTeamApi api;
        api.status = 401;
        api.response = R"({"error":"Unauthorized"})";
        TeamClient client;
        QSignalSpy sent(&client, &TeamClient::sent);
        QSignalSpy failed(&client, &TeamClient::failed);
        client.send(QJsonObject{{QStringLiteral("author"), QStringLiteral("Bob")},
                                {QStringLiteral("feedback"), QJsonObject()},
                                {QStringLiteral("annotated"), QJsonArray()}},
                    api.feedbackUrl());
        QTRY_COMPARE(failed.size(), 1);
        QCOMPARE(failed.first().first().toString(), QStringLiteral("Team key rejected"));
        QCOMPARE(sent.size(), 0);
    }
};

QTEST_MAIN(TeamTests)
#include "team_test.moc"