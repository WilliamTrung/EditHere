#include "i18n.h"
#include "model.h"
#include "settings.h"
#include "settingsdialog.h"
#include <QComboBox>
#include <QCoreApplication>
#include <QDir>
#include <QFile>
#include <QImage>
#include <QJsonDocument>
#include <QJsonObject>
#include <QPushButton>
#include <QLibraryInfo>
#include <QRegularExpression>
#include <QSettings>
#include <QTemporaryDir>
#include <QTest>
#include <stdexcept>
using namespace h2d;
namespace {
QString errorFromProject(const QString &path) {
    try {
        loadDocument(path);
    } catch (const std::exception &error) {
        return QString::fromUtf8(error.what());
    }
    return {};
}
QString prebuiltEnglishTranslation() {
    return QStringLiteral(QT_TESTCASE_SOURCEDIR "/app/translations/built/edithere_en.qm");
}
QString prebuiltVietnameseTranslation() {
    return QStringLiteral(QT_TESTCASE_SOURCEDIR "/app/translations/built/edithere_vi.qm");
}
} // namespace
class I18nTests : public QObject {
    Q_OBJECT
  private slots:
    void languageModesResolveToLocaleIds() {
        QCOMPARE(resolveLanguage(LanguageMode::English), QString("en"));
        QCOMPARE(resolveLanguage(LanguageMode::Vietnamese), QString("vi"));
        const auto system = resolveLanguage(LanguageMode::System);
        QVERIFY2(system == "en" || system == "vi", qPrintable(system));
        QCOMPARE(languageDisplayName(LanguageMode::English), QString("English"));
        QCOMPARE(languageDisplayName(LanguageMode::Vietnamese), QString::fromUtf8("Tiếng Việt"));
    }
    void switchingLanguagesReachesEveryContext() {
        QVERIFY(QFile::exists(prebuiltEnglishTranslation()));
        QVERIFY(installLanguage(LanguageMode::English));
        QCOMPARE(currentLanguage(), QString("en"));
        QVERIFY(!isChineseInterface());
        QTest::qWait(1);

        QCOMPARE(localizedLabel(QString::fromUtf8("色块区域")), QString("Color region"));
        QCOMPARE(QCoreApplication::translate("EditHere", "Whole screen"), QString("Whole screen"));
        QCOMPARE(localizedLabel(QString("action-button")), QString("action-button"));

        QTemporaryDir directory;
        QVERIFY(directory.isValid());
        const auto broken = directory.filePath("broken.json");
        QFile file(broken);
        QVERIFY(file.open(QIODevice::WriteOnly));
        QVERIFY(file.write("{ not json") > 0);
        file.close();
        QCOMPARE(errorFromProject(broken), QString("JSON format is invalid"));

        SettingsDialog dialog(defaultSettings());
        QCOMPARE(dialog.windowTitle(), QString("EditHere Settings"));
        QCOMPARE(dialog.findChild<QPushButton *>("exportDiagnostics")->text(), QString("Export diagnostics…"));

        auto language = dialog.findChild<QComboBox *>("interfaceLanguage");
        QVERIFY(language);
        QCOMPARE(language->count(), 3);
        QCOMPARE(language->itemText(language->findData(static_cast<int>(LanguageMode::English))),
                 QString("English"));
        QCOMPARE(language->itemText(language->findData(static_cast<int>(LanguageMode::Vietnamese))),
                 QString::fromUtf8("Tiếng Việt"));
    }
    void legacyChinesePreferenceMapsToEnglish() {
        QTemporaryDir directory;
        QVERIFY(directory.isValid());
        const auto path = directory.filePath("settings.ini");
        QSettings raw(path, QSettings::IniFormat);
        raw.setValue("version", 1);
        raw.setValue("appearance/language", "zh_TW");
        raw.sync();
        QCOMPARE(loadSettings(path).language, LanguageMode::English);
        raw.setValue("appearance/language", "zh_CN");
        raw.sync();
        QCOMPARE(loadSettings(path).language, LanguageMode::English);
    }
    void vietnameseTranslationLoads() {
        QVERIFY(QFile::exists(prebuiltVietnameseTranslation()));
        QVERIFY(installLanguage(LanguageMode::Vietnamese));
        QCOMPARE(currentLanguage(), QString("vi"));
        QVERIFY(!isChineseInterface());
    }
    void brokenProjectMessagesStayOneString() {
        QImage image(16, 16, QImage::Format_ARGB32);
        image.fill(Qt::white);
        auto document = fromImage(image, "file", "拼接文案");
        const auto healthy = QJsonDocument::fromJson(serializeDocument(document, true)).object();
        auto capture = healthy["capture"].toObject();
        QVERIFY(capture.contains("title"));
        capture["renamed"] = capture.take("title");
        auto broken = healthy;
        broken["capture"] = capture;
        QTemporaryDir directory;
        QVERIFY(directory.isValid());
        const auto path = directory.filePath("missing-field.EDITHERE");
        saveBytes(path, QJsonDocument(broken).toJson());

        QVERIFY(installLanguage(LanguageMode::English));
        QTest::qWait(1);
        QCOMPARE(errorFromProject(path), QString("The project is missing the field: title"));
    }
    void qtOwnStringsFollowTheInterfaceLanguage() {
        const auto translations = QLibraryInfo::path(QLibraryInfo::TranslationsPath);
        if (QDir(translations).entryList({"qtbase_en.qm", "qt_en.qm"}, QDir::Files).isEmpty())
            QSKIP(qPrintable(QString("No Qt English catalogue is deployed in %1.").arg(translations)));

        QVERIFY(installLanguage(LanguageMode::English));
        QCOMPARE(QCoreApplication::translate("QPlatformTheme", "Save"), QString("Save"));
    }
    void exportedFeedbackUsesEnglishTargetLabels() {
        static const QRegularExpression cjk(
            QStringLiteral("[\\x{3400}-\\x{9FFF}\\x{3000}-\\x{303F}\\x{FF00}-\\x{FFEF}]"));
        auto doc = fromImage(exampleImage(), "demo", "Labels");
        Note note;
        note.point = {5, 5};
        note.comment = "Highlight";
        note.target = manualTarget();
        doc.notes.append(note);
        Note legacy;
        legacy.isPoint = false;
        legacy.rect = {10, 10, 40, 40};
        legacy.comment = "Region";
        auto legacyTarget = manualTarget();
        legacyTarget["label"] = QString::fromUtf8("色块区域");
        legacyTarget["method"] = "color-region";
        legacy.target = legacyTarget;
        doc.notes.append(legacy);
        const auto exported = exportDocument(doc, true);
        bool sawColorRegion = false;
        bool sawManual = false;
        for (const auto &value : exported["annotations"].toArray()) {
            const auto annotation = value.toObject();
            const auto label = annotation["target"].toObject()["label"].toString();
            QVERIFY2(!cjk.match(label).hasMatch(), qPrintable(label));
            if (label == QStringLiteral("Color region"))
                sawColorRegion = true;
            if (label == QStringLiteral("Manual annotation"))
                sawManual = true;
        }
        QVERIFY(sawColorRegion);
        QVERIFY(sawManual);
        auto legacyTargetJson = manualTarget();
        legacyTargetJson["label"] = QString::fromUtf8("手动标注");
        normalizeTargetLabel(legacyTargetJson);
        QCOMPARE(legacyTargetJson["label"].toString(), QStringLiteral("Manual annotation"));
    }
    void oneFeatureKeepsOneEnglishName() {
        // README.md presents this feature as "Explode" (大爆炸) in three places, and the
        // code agrees (explodeButton, glyph("explode"), the E shortcut, Editor::explode).
        // The interface has to agree too. Pinning it here means a rename on either side --
        // catalogue or documentation -- shows up as a failing test instead of only being
        // noticed by someone reading both.
        QVERIFY(installLanguage(LanguageMode::English));
        QCOMPARE(QCoreApplication::translate("h2d::Editor", "大爆炸"), QString("Explode"));
        QCOMPARE(QCoreApplication::translate("h2d", "切换大爆炸"), QString("Toggle Explode"));
        QCOMPARE(QCoreApplication::translate("h2d::LayoutCanvas", "大爆炸组件画布"),
                 QString("Explode component canvas"));
        QCOMPARE(QCoreApplication::translate("h2d::GuideOverlay", "用大爆炸调整布局"),
                 QString("Adjust the layout with Explode"));
    }
};
QTEST_MAIN(I18nTests)
#include "i18n_test.moc"