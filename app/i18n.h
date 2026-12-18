#pragma once
#include "settings.h"
#include "targetlabels.h"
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

// UI label for a target identifier (English or legacy Chinese).
QString localizedLabel(const QString &label);
} // namespace h2d