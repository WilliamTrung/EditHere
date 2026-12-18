#pragma once
#include "settings.h"
#include <QString>
namespace h2d {
QString languageDisplayName(LanguageMode mode);

// Locale installed for the choice: "en", "vi", or from systemLocale() for System.
QString resolveLanguage(LanguageMode mode);

QString currentLanguage();

bool installLanguage(LanguageMode mode);

// Drops installed translators so tr() resolves to Chinese source strings.
void resetInterfaceLanguage();

// True when Chinese glyphs are shown without a Latin/Vietnamese translation.
bool isChineseInterface();

// Region labels such as "色块区域" double as stable identifiers in feedback JSON.
QString localizedLabel(const QString &label);
} // namespace h2d