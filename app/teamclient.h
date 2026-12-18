#pragma once
#include "feedbackexport.h"
#include <QJsonObject>
#include <QObject>
#include <QString>
class QNetworkAccessManager;
class QNetworkReply;
namespace h2d {
bool validTeamServerUrl(const QString &url);
QJsonObject buildTeamPayload(const FeedbackBundle &bundle, const QString &author, const QString &title,
                             const QString &source);
class TeamClient final : public QObject {
    Q_OBJECT
  public:
    explicit TeamClient(QObject *parent = nullptr);
    void setServerUrl(const QString &url);
    void setTeamKey(const QString &key);
    void send(const QJsonObject &payload);
    void send(const QJsonObject &payload, const QUrl &endpoint);
  signals:
    void sent(QString id, int notes);
    void failed(QString message);

  private:
    void finishReply(QNetworkReply *reply);
    QNetworkAccessManager *network_;
    QString serverUrl_;
    QString teamKey_;
};
} // namespace h2d