#include "targetlabels.h"
#include <QHash>
namespace h2d {
QString canonicalTargetLabel(const QString &label) {
    static const QHash<QString, QString> legacy = {
        {QString::fromUtf8("内容区域"), QStringLiteral("Content region")},
        {QString::fromUtf8("单元格"), QStringLiteral("Cell")},
        {QString::fromUtf8("手动标注"), QStringLiteral("Manual annotation")},
        {QString::fromUtf8("手动区域"), QStringLiteral("Manual region")},
        {QString::fromUtf8("整个图片"), QStringLiteral("Whole image")},
        {QString::fromUtf8("整个屏幕"), QStringLiteral("Whole screen")},
        {QString::fromUtf8("整个表格"), QStringLiteral("Whole table")},
        {QString::fromUtf8("窗口"), QStringLiteral("Window")},
        {QString::fromUtf8("色块区域"), QStringLiteral("Color region")},
        {QString::fromUtf8("表格列"), QStringLiteral("Table column")},
        {QString::fromUtf8("表格行"), QStringLiteral("Table row")},
        {QString::fromUtf8("边框区域"), QStringLiteral("Border region")},
    };
    const auto it = legacy.constFind(label);
    return it == legacy.constEnd() ? label : it.value();
}
void normalizeTargetLabel(QJsonObject &target) {
    if (!target.value("label").isString())
        return;
    const QString canonical = canonicalTargetLabel(target.value("label").toString());
    if (canonical != target.value("label").toString())
        target.insert("label", canonical);
}
QJsonObject exportTargetForAgents(const QJsonObject &target) {
    QJsonObject copy = target;
    normalizeTargetLabel(copy);
    return copy;
}
} // namespace h2d