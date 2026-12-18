#include "i18n.h"
#include "ui.h"
#include <QCoreApplication>
#include <QEvent>
#include <QLibraryInfo>
#include <QLocale>
#include <QTranslator>
namespace h2d {
namespace {
QTranslator *appTranslator = nullptr;
QTranslator *qtTranslator = nullptr;
QString installedLocale;

QString systemLocale() {
    const auto languages = QLocale::system().uiLanguages();
    for (const auto &language : languages) {
        const QLocale locale(language);
        if (locale.language() == QLocale::Vietnamese ||
            language.startsWith(QLatin1String("vi"), Qt::CaseInsensitive))
            return QStringLiteral("vi");
        if (language.startsWith(QLatin1String("en"), Qt::CaseInsensitive))
            return QStringLiteral("en");
    }
    return QStringLiteral("en");
}

void removeTranslators() {
    if (appTranslator) {
        QCoreApplication::removeTranslator(appTranslator);
        delete appTranslator;
        appTranslator = nullptr;
    }
    if (qtTranslator) {
        QCoreApplication::removeTranslator(qtTranslator);
        delete qtTranslator;
        qtTranslator = nullptr;
    }
}
} // namespace
QString languageDisplayName(LanguageMode mode) {
    switch (mode) {
    case LanguageMode::English:
        return QString::fromUtf8("English");
    case LanguageMode::Vietnamese:
        return QString::fromUtf8("Tiếng Việt");
    case LanguageMode::System:
        break;
    }
    return QCoreApplication::translate("h2d", "跟随系统");
}
QString resolveLanguage(LanguageMode mode) {
    switch (mode) {
    case LanguageMode::English:
        return "en";
    case LanguageMode::Vietnamese:
        return "vi";
    case LanguageMode::System:
        break;
    }
    return systemLocale();
}
QString currentLanguage() {
    return installedLocale;
}
bool isChineseInterface() {
    return installedLocale.isEmpty();
}
void resetInterfaceLanguage() {
    removeTranslators();
    installedLocale.clear();
    applyInterfaceFont();
    QEvent languageChange(QEvent::LanguageChange);
    QCoreApplication::sendEvent(QCoreApplication::instance(), &languageChange);
}
bool installLanguage(LanguageMode mode) {
    removeTranslators();
    installedLocale = resolveLanguage(mode);
    bool available = true;
    auto translator = new QTranslator;
    if (translator->load(":/i18n/edithere_" + installedLocale + ".qm") ||
        translator->load(":/i18n/edithere_" + installedLocale)) {
        QCoreApplication::installTranslator(translator);
        appTranslator = translator;
    } else {
        delete translator;
        installedLocale.clear();
        available = false;
    }
    const auto qtTranslations = QLibraryInfo::path(QLibraryInfo::TranslationsPath);
    auto qt = new QTranslator;
    if (qt->load("qtbase_" + installedLocale + ".qm", qtTranslations) ||
        qt->load("qtbase_" + installedLocale, qtTranslations) ||
        qt->load("qt_" + installedLocale + ".qm", qtTranslations) ||
        qt->load("qt_" + installedLocale, qtTranslations)) {
        QCoreApplication::installTranslator(qt);
        qtTranslator = qt;
    } else {
        delete qt;
    }
    applyInterfaceFont();
    QEvent languageChange(QEvent::LanguageChange);
    QCoreApplication::sendEvent(QCoreApplication::instance(), &languageChange);
    return available;
}
QString localizedLabel(const QString &label) {
    if (label.isEmpty())
        return label;
    const QString canonical = canonicalTargetLabel(label);
    return QCoreApplication::translate("EditHere", canonical.toUtf8().constData());
}
} // namespace h2d