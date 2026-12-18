#pragma once
#include <QJsonObject>
#include <QString>
namespace h2d {
QString canonicalTargetLabel(const QString &label);
void normalizeTargetLabel(QJsonObject &target);
QJsonObject exportTargetForAgents(const QJsonObject &target);
} // namespace h2d