#pragma once
#include "feedbackexport.h"
#include <QJsonArray>
#include <QJsonObject>
#include <QObject>
#include <QString>
class QNetworkAccessManager;
class QNetworkReply;
namespace h2d {
bool validTeamServerUrl(const QString &url);
QJsonObject buildTeamPayload(const FeedbackBundle &bundle, const QString &author, const QString &title,
                             const QString &source, const QString &project = {}, const QString &screen = {});
QString captureTitleFromBundle(const FeedbackBundle &bundle);
QString teamSourcePageUrl(const QString &captureTitle);
class TeamClient final : public QObject {
    Q_OBJECT
  public:
    explicit TeamClient(QObject *parent = nullptr);
    void setServerUrl(const QString &url);
    void setTeamKey(const QString &key);
    void send(const QJsonObject &payload);
    void send(const QJsonObject &payload, const QUrl &endpoint);
    void fetchProjects();
    void fetchProjects(const QUrl &endpoint);
  signals:
    void sent(QString id, int notes);
    void failed(QString message);
    void projectsFetched(QJsonArray items);

  private:
    void finishReply(QNetworkReply *reply);
    QNetworkAccessManager *network_;
    QString serverUrl_;
    QString teamKey_;
};
} // namespace h2d