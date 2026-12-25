'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { hashPassword } = require('./totp');

const DATA_DIR = path.join(__dirname, '..', 'data');
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

/**
 * Helper to format Date as YYYY-MM-DD in UTC/local consistent format.
 * @param {Date} dateObj
 * @returns {string}
 */
function formatDateKey(dateObj = new Date()) {
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Build the default seed state for the KV-TV Store (100% Link-Only Mode).
 * @returns {object}
 */
function createInitialStoreData() {
  const now = new Date();

  const apps = [
    {
      id: 'kv-store',
      name: 'KV-Store TV',
      edition: 'Ứng dụng Android TV chính thức',
      edition_vi: 'Ứng dụng Android TV chính thức',
      edition_en: 'Official Android TV Client',
      packageName: 'net.vndns.tv.store',
      version: '1.1.0',
      versionCode: 2,
      releaseOnly: false,
      size: '2.5 MB',
      fileSize: 2619558,
      fileSizeFormatted: '2.5 MB',
      shortCode: '88000',
      shortPath: 'tv.vndns.net/88000',
      ultraShortPath: 'tv.vndns.net/0',
      aftvCode: '2179554',
      category: 'Media Center',
      featured: true,
      preConfigured: true,
      presetSummary:
        'Cài đặt 1-chạm, Trung tâm Cập nhật & nâng cấp mọi ứng dụng Media 4K HDR cho Android TV',
      presetSummary_vi:
        'Cài đặt 1-chạm, Trung tâm Cập nhật & nâng cấp mọi ứng dụng Media 4K HDR cho Android TV',
      presetSummary_en:
        '1-click install, Updates Center & auto-upgrade for all Media and 4K HDR apps on Android TV',
      description:
        'Ứng dụng chính thức của KV-Store dành cho Android TV / Google TV với giao diện Astryx Cinema Obsidian mới. Tích hợp Trung tâm Cập nhật, tải APK có thanh tiến trình, xác thực SHA-256 và tự động nâng cấp ứng dụng khác chữ ký.',
      description_vi:
        'Ứng dụng chính thức của KV-Store dành cho Android TV / Google TV với giao diện Astryx Cinema Obsidian mới. Tích hợp Trung tâm Cập nhật, tải APK có thanh tiến trình, xác thực SHA-256 và tự động nâng cấp ứng dụng khác chữ ký.',
      description_en:
        'Official KV-Store client for Android TV / Google TV featuring the new Astryx Cinema Obsidian interface, built-in Updates Center, live APK download progress, SHA-256 verification, and signature-mismatch replacement.',
      presetFeatures: [
        'Giao diện Astryx Cinema Obsidian tối ưu cho điều hướng D-Pad 10-foot TV',
        'Trung tâm Cập nhật tự động kiểm tra phiên bản mới cho cả KV-Store và mọi ứng dụng',
        'Hiển thị tiến trình tải APK trực tiếp, kiểm tra SHA-256 & máy chủ dự phòng Forgejo',
        'Tự động hỗ trợ gỡ bản cũ khác chữ ký (SmartTube) rồi cài bản chính thức mới',
      ],
      presetFeatures_vi: [
        'Giao diện Astryx Cinema Obsidian tối ưu cho điều hướng D-Pad 10-foot TV',
        'Trung tâm Cập nhật tự động kiểm tra phiên bản mới cho cả KV-Store và mọi ứng dụng',
        'Hiển thị tiến trình tải APK trực tiếp, kiểm tra SHA-256 & máy chủ dự phòng Forgejo',
        'Tự động hỗ trợ gỡ bản cũ khác chữ ký (SmartTube) rồi cài bản chính thức mới',
      ],
      presetFeatures_en: [
        'Astryx Cinema Obsidian UI built for crisp 10-foot TV D-Pad navigation',
        'Updates Center automatically checks for both KV-Store self-updates and app updates',
        'Live APK download progress bar, SHA-256 verification & Forgejo failover',
        'Automatic uninstall-then-reinstall workflow for signature changes (e.g. SmartTube)',
      ],
      color: '#E50914',
      iconType: 'store',
      downloads: 8804,
      rating: '5.0',
      minAndroid: 'Android TV 5.0+ (API 21+)',
      arch: 'Universal (arm64-v8a + armeabi-v7a)',
      sha256: '166c1f312389dcdb52575479894cb37c09aba163ad5c4bff609435bb2dff3646',
      signingCertSha256: 'e89668e5f473a3193e7d624d2d1679985ec8e612bce1bf969661634fd33e218b',
      apkFileName: 'kv-store.apk',
      presetFileName: null,
      apkUrl: 'https://tv.vndns.net/uploads/kv-store.apk',
      backupApkUrl:
        'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kv-store.apk',
      presetUrl: null,
      changelog_vi:
        '• Giao diện Astryx Cinema Obsidian mới (Dark & Light mode)\n• Trung tâm Cập nhật tích hợp tự cập nhật KV-Store & nâng cấp tất cả ứng dụng\n• Thanh tiến trình tải APK trực tiếp, kiểm tra SHA-256 & quyền cài đặt\n• Tự động xử lý đổi chữ ký khi nâng cấp SmartTube lên bản chính thức',
      changelog_en:
        '• Redesigned Astryx Cinema Obsidian interface (Dark & Light modes)\n• Built-in Updates Center for KV-Store self-update & bulk app upgrades\n• Live APK download progress, SHA-256 verification & Unknown Sources prompt\n• Automated uninstall-then-reinstall handling for incompatible signatures',
      updatedAt: new Date(now.getTime()).toISOString(),
    },
    {
      id: 'jellyfin-kv',
      name: 'Jellyfin TV',
      edition: 'Bản tối ưu KV · 4K HDR Direct Play',
      edition_vi: 'Bản tối ưu KV · 4K HDR Direct Play',
      edition_en: 'KV-Optimized Edition',
      packageName: 'org.jellyfin.androidtv',
      version: '0.19.10',
      versionCode: 191099,
      releaseOnly: false,
      size: '20.9 MB',
      fileSize: 21955905,
      fileSizeFormatted: '20.9 MB',
      shortCode: '88101',
      shortPath: 'tv.vndns.net/88101',
      ultraShortPath: 'tv.vndns.net/1',
      aftvCode: '5798721',
      category: 'Media Center',
      featured: true,
      preConfigured: true,
      presetSummary:
        'Kết nối sẵn máy chủ KV Media + cấu hình ExoPlayer phát trực tiếp 4K HDR10 / Dolby Vision',
      presetSummary_vi:
        'Kết nối sẵn máy chủ KV Media + cấu hình ExoPlayer phát trực tiếp 4K HDR10 / Dolby Vision',
      presetSummary_en:
        'Pre-linked to KV Media Server + Direct Play 4K HDR10/Dolby Vision ExoPlayer profile',
      description:
        'Bản dựng Jellyfin tùy biến cho Android TV với khả năng tự động kết nối máy chủ KV Media, phát trực tiếp 4K HEVC 10-bit không cần transcode và hỗ trợ phụ đề tiếng Việt / tiếng Anh.',
      description_vi:
        'Bản dựng Jellyfin tùy biến cho Android TV với khả năng tự động kết nối máy chủ KV Media, phát trực tiếp 4K HEVC 10-bit không cần transcode và hỗ trợ phụ đề tiếng Việt / tiếng Anh.',
      description_en:
        'Custom Android TV build of Jellyfin with pre-configured KV Media Server discovery, Direct Play 4K HEVC 10-bit profiles, and styled Vietnamese/English subtitles.',
      presetFeatures: [
        'Tự động tìm kiếm & điền sẵn địa chỉ máy chủ',
        'Trình phát ExoPlayer tăng tốc phần cứng + dự phòng libVLC',
        'Phát trực tiếp 4K HEVC 10-bit không qua transcode',
        'Định kiểu phụ đề tiếng Việt & tiếng Anh mặc định',
      ],
      presetFeatures_vi: [
        'Tự động tìm kiếm & điền sẵn địa chỉ máy chủ',
        'Trình phát ExoPlayer tăng tốc phần cứng + dự phòng libVLC',
        'Phát trực tiếp 4K HEVC 10-bit không qua transcode',
        'Định kiểu phụ đề tiếng Việt & tiếng Anh mặc định',
      ],
      presetFeatures_en: [
        'Auto-discovery & pre-filled server URL',
        'Hardware-accelerated ExoPlayer + libVLC fallback',
        'Zero-transcode 4K HEVC 10-bit Direct Play',
        'Vietnamese & English default subtitle styling',
      ],
      color: '#00A4DC',
      iconType: 'jellyfin',
      downloads: 635,
      rating: '4.9',
      minAndroid: 'Android TV 7.0+',
      arch: 'Universal (arm64-v8a + armeabi-v7a)',
      sha256: '04a486b3f7c3148e3e400d313de12af121f9008f354857ef519cdea495f74f3c',
      signingCertSha256: 'e89668e5f473a3193e7d624d2d1679985ec8e612bce1bf969661634fd33e218b',
      apkFileName: 'jellyfin-kv.apk',
      presetFileName: null,
      apkUrl: 'https://tv.vndns.net/uploads/jellyfin-kv.apk',
      backupApkUrl:
        'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/jellyfin-kv.apk',
      presetUrl: null,
      updatedAt: new Date(now.getTime() - 2 * 86400000).toISOString(),
    },
    {
      id: 'kodi-kv',
      name: 'Kodi 21 Omega',
      edition: 'Cài Sẵn Giao Diện Netflix Bingie v2.0.2 & KV-Netflix (98.7 MB · Zero-Setup)',
      edition_vi: 'Cài Sẵn Giao Diện Netflix Bingie v2.0.2 & KV-Netflix (98.7 MB · Zero-Setup)',
      edition_en: 'Pre-Configured Netflix Bingie v2.0.2 Skin & KV-Netflix (98.7 MB · Zero-Setup)',
      packageName: 'org.xbmc.kodi',
      version: '21.3-Omega',
      versionCode: 2103000,
      releaseOnly: false,
      size: '98.7 MB',
      fileSize: 103524213,
      fileSizeFormatted: '98.7 MB',
      shortCode: '88102',
      shortPath: 'tv.vndns.net/88102',
      ultraShortPath: 'tv.vndns.net/2',
      aftvCode: '3939162',
      category: 'Media Center',
      featured: true,
      preConfigured: true,
      presetSummary:
        'Kodi 21.3 Omega tích hợp sẵn giao diện Netflix Bingie v2.0.2 (Hero Spotlight + 6 hàng poster) & Addon KV-Netflix 4K (98.7 MB) — cài là xem ngay.',
      presetSummary_vi:
        'Kodi 21.3 Omega tích hợp sẵn giao diện Netflix Bingie v2.0.2 (Hero Spotlight + 6 hàng poster) & Addon KV-Netflix 4K (98.7 MB) — cài là xem ngay.',
      presetSummary_en:
        'Zero-setup Kodi 21.3 Omega (98.7 MB) with authentic Netflix Bingie v2.0.2 skin pre-installed & active on boot + live KV-Netflix 4K Spotlight & hubs.',
      description:
        'Bản Kodi 21.3 Omega đóng gói sẵn hoàn chỉnh (98.7 MB APK) dành cho Android TV 5.0+: cài đặt và kích hoạt mặc định giao diện Netflix Bingie (skin.bingie v2.0.2) với màn hình Hero Spotlight đầu trang, 6 hàng poster trang chủ, Hub Phim Lẻ / Phim Bộ / Mới & Phổ Biến và Tìm kiếm tích hợp trực tiếp kho KV-Netflix 4K + proxy HLS Vietsub — cài xong là dùng ngay, không qua trình hướng dẫn cài đặt.',
      description_vi:
        'Bản Kodi 21.3 Omega đóng gói sẵn hoàn chỉnh (98.7 MB APK) dành cho Android TV 5.0+: cài đặt và kích hoạt mặc định giao diện Netflix Bingie (skin.bingie v2.0.2) với màn hình Hero Spotlight đầu trang, 6 hàng poster trang chủ, Hub Phim Lẻ / Phim Bộ / Mới & Phổ Biến và Tìm kiếm tích hợp trực tiếp kho KV-Netflix 4K + proxy HLS Vietsub — cài xong là dùng ngay, không qua trình hướng dẫn cài đặt.',
      description_en:
        'Zero-setup pre-configured Kodi 21.3 Omega (98.7 MB APK) for Android TV 5.0+: ships with the authentic Netflix Bingie skin (skin.bingie v2.0.2) enabled as the default theme out of the box, pre-wired Spotlight Hero banner, 6 Home poster rows, Movie/TV/New hubs, and Bingie Search connected directly to plugin.video.kvnetflix + Vietsub HLS proxy.',
      notes_vi:
        'Nếu TV đang cài bản Kodi gốc từ Play Store hoặc bản cũ khác chữ ký, KV-Store sẽ tự nhắc gỡ bản cũ rồi cài bản tích hợp sẵn KV-Netflix này (hoặc bấm "Gỡ Kodi cũ / xung đột" bên dưới). Trên TV Android 9 bộ nhớ trống thấp (< 1 GB), hãy bấm "Xóa bộ nhớ tạm APK" & dọn cache TV trong Cài đặt → Bộ nhớ trước khi cài, hoặc thử gói Kodi Legacy 19.5 (mã 88107).',
      notes_en:
        'If an official Play Store or differently-signed Kodi build is already installed, KV-Store will prompt to uninstall it before installing this pre-configured KV-TV build (or tap "Uninstall Old / Conflicting Kodi" below). On low-storage (< 1 GB) Android 9 TVs, tap "Clear APK Cache" & clear TV Cached Data under Settings → Storage first, or try Kodi Legacy 19.5 (code 88107).',
      presetFeatures: [
        'Tích hợp & kích hoạt mặc định giao diện Netflix Bingie (skin.bingie v2.0.2) cùng toàn bộ 24 addon phụ trợ ngay khi mở lần đầu',
        'Hero Spotlight & 6 hàng Poster trang chủ + Hub Phim Lẻ / Phim Bộ / Mới & Phổ Biến + Tìm kiếm gắn sẵn KV-Netflix 4K',
        'Addon plugin.video.kvnetflix tự bật kèm proxy HLS Vietsub & đệm 64 MB, bỏ qua bước chào mừng rườm rà — 0 thao tác cài thêm',
        'Tối ưu dung lượng tinh gọn chỉ 98.7 MB (loại bỏ gói logo hãng 64 MB dư thừa), ký chuẩn v1/v2/v3 cho Android 5–15',
      ],
      presetFeatures_vi: [
        'Tích hợp & kích hoạt mặc định giao diện Netflix Bingie (skin.bingie v2.0.2) cùng toàn bộ 24 addon phụ trợ ngay khi mở lần đầu',
        'Hero Spotlight & 6 hàng Poster trang chủ + Hub Phim Lẻ / Phim Bộ / Mới & Phổ Biến + Tìm kiếm gắn sẵn KV-Netflix 4K',
        'Addon plugin.video.kvnetflix tự bật kèm proxy HLS Vietsub & đệm 64 MB, bỏ qua bước chào mừng rườm rà — 0 thao tác cài thêm',
        'Tối ưu dung lượng tinh gọn chỉ 98.7 MB (loại bỏ gói logo hãng 64 MB dư thừa), ký chuẩn v1/v2/v3 cho Android 5–15',
      ],
      presetFeatures_en: [
        'Authentic Netflix Bingie skin (skin.bingie v2.0.2) + 24 dependencies pre-installed & set as the default active theme',
        'Pre-wired Hero Spotlight, 6 Home rows, Movie/TV/New Hubs & Search linked directly to live KV-Netflix 4K catalogs',
        'Auto-enabled plugin.video.kvnetflix + Vietsub HLS proxy + 64 MB cache with Bingie setup wizards bypassed — zero user setup',
        'Slim 98.7 MB single-ABI APK (64 MB studio-logo bloat stripped) signed v1/v2/v3 for Android 5.0 through Android 15',
      ],
      color: '#17B2E7',
      iconType: 'kodi',
      downloads: 764,
      rating: '4.9',
      minAndroid: 'Android TV 5.0+ (API 21+)',
      arch: 'ARMv7 32-bit (Netflix Bingie · mọi TV ARM 5.0+)',
      sha256: 'dc46e86e2f3ba4c6c7bb6438edb0e0938aaae003cf12bd339ab8d5eea13af882',
      signingCertSha256: 'c918fa005aa5fe06d860930f5c42e3e6a9ec99b3166f12179e40773b6d4bedfd',
      apkFileName: 'kodi-kv.apk',
      presetFileName: null,
      apkUrl: 'https://tv.vndns.net/uploads/kodi-kv.apk',
      backupApkUrl:
        'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kodi-kv.apk',
      presetUrl: 'https://tv.vndns.net/api/download/kodi-kv?type=preset',
      changelog_vi:
        '• Tích hợp sẵn giao diện Netflix Bingie thật (skin.bingie v2.0.2) kích hoạt mặc định ngay khi mở Kodi, không cần tự cài repository hay add-on\n• Kết nối sẵn Hero Spotlight, 6 hàng poster Trang chủ, Hub Phim Lẻ / Phim Bộ / Mới & Phổ Biến và Tìm kiếm thẳng tới KV-Netflix 4K\n• Tự động chuyển sang Bingie cho người dùng nâng cấp từ bản trước và giữ dung lượng APK gọn nhẹ (98.7 MB ARMv7 / 99.1 MB ARM64)',
      changelog_en:
        '• Bundled authentic Netflix Bingie skin (skin.bingie v2.0.2 + 24 dependencies) active by default on launch — zero manual repo or addon setup\n• Pre-wired Hero Spotlight, 6 Home poster rows, Movie/TV/New Hubs & Bingie Search directly to live KV-Netflix 4K feeds\n• Seamless auto-switch to skin.bingie on upgrade from prior builds while staying slim (98.7 MB ARMv7 / 99.1 MB ARM64)',
      apkVariants: [
        {
          id: 'armv7',
          recommended: true,
          label_vi: 'Kodi 21.3 · ARMv7 32-bit Netflix Bingie (Mặc định · 98.7 MB)',
          label_en: 'Kodi 21.3 · ARMv7 32-bit Netflix Bingie (Default · 98.7 MB)',
          hint_vi:
            'Khuyên dùng cho hầu hết Android TV / TV Box 32-bit & 64-bit (cài sẵn giao diện Netflix Bingie v2.0.2 + KV-Netflix).',
          hint_en:
            'Recommended for most 32-bit & 64-bit ARM Android TVs (pre-installed Netflix Bingie v2.0.2 + KV-Netflix).',
          arch: 'armeabi-v7a',
          version: '21.3-Omega',
          versionCode: 2103000,
          size: '98.7 MB',
          fileSize: 103524213,
          apkFileName: 'kodi-kv.apk',
          sha256: 'dc46e86e2f3ba4c6c7bb6438edb0e0938aaae003cf12bd339ab8d5eea13af882',
          signingCertSha256:
            'c918fa005aa5fe06d860930f5c42e3e6a9ec99b3166f12179e40773b6d4bedfd',
          apkUrl: 'https://tv.vndns.net/uploads/kodi-kv.apk',
          backupApkUrl:
            'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kodi-kv.apk',
        },
        {
          id: 'arm64',
          recommended: false,
          label_vi: 'Kodi 21.3 · ARM64 64-bit Netflix Bingie (99.1 MB)',
          label_en: 'Kodi 21.3 · ARM64 64-bit Netflix Bingie (99.1 MB)',
          hint_vi:
            'Dùng bản này nếu TV chạy hệ điều hành thuần 64-bit hoặc từ chối bản ARMv7 32-bit (cài sẵn Netflix Bingie v2.0.2 + KV-Netflix).',
          hint_en:
            'Use if your TV runs strict 64-bit Android TV or rejects ARMv7 (includes Netflix Bingie v2.0.2 + KV-Netflix).',
          arch: 'arm64-v8a',
          version: '21.3-Omega',
          versionCode: 2103001,
          size: '99.1 MB',
          fileSize: 103859997,
          apkFileName: 'kodi-kv-arm64.apk',
          sha256: 'edfe2f1cf3f7fc7068beb555ec24b36af7ee61c0d9ac686598166cd090f63212',
          signingCertSha256:
            'c918fa005aa5fe06d860930f5c42e3e6a9ec99b3166f12179e40773b6d4bedfd',
          apkUrl: 'https://tv.vndns.net/uploads/kodi-kv-arm64.apk',
          backupApkUrl:
            'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kodi-kv-arm64.apk',
        },
        {
          id: 'nexus20-armv7',
          recommended: false,
          label_vi: 'Kodi 20.5 Nexus · Dự phòng Cài Sẵn (68.7 MB)',
          label_en: 'Kodi 20.5 Nexus · Pre-Set Fallback (68.7 MB)',
          hint_vi:
            'Dự phòng tương thích rộng cho TV Android 7–9 cũ (đã cài sẵn giao diện Netflix + KV-Netflix).',
          hint_en:
            'Broad compatibility fallback for older Android 7–9 TVs (includes Netflix UI + KV-Netflix).',
          arch: 'armeabi-v7a',
          version: '20.5-Nexus',
          versionCode: 2005000,
          size: '68.7 MB',
          fileSize: 72064342,
          apkFileName: 'kodi-kv-20-armv7.apk',
          sha256: '2d3988d14b27b7af6d6ebc81d184b1cc7241757e7a98ac6db13c54ea52104c78',
          signingCertSha256:
            'c918fa005aa5fe06d860930f5c42e3e6a9ec99b3166f12179e40773b6d4bedfd',
          apkUrl: 'https://tv.vndns.net/uploads/kodi-kv-20-armv7.apk',
          backupApkUrl:
            'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kodi-kv-20-armv7.apk',
        },
      ],
      updatedAt: new Date(now.getTime()).toISOString(),
    },
    {
      id: 'kodi-legacy',
      name: 'Kodi Legacy (Android 5–9)',
      edition: '19.5 Matrix Cài Sẵn Netflix Bingie (129.0 MB) + Dự phòng 18.9 / 20.5',
      edition_vi: '19.5 Matrix Cài Sẵn Netflix Bingie (129.0 MB) + Dự phòng 18.9 / 20.5',
      edition_en: 'Pre-Set 19.5 Matrix Netflix Bingie (129.0 MB) + 20.5 / 18.9 Options',
      packageName: 'org.xbmc.kodi',
      version: '19.5-Matrix',
      versionCode: 1905000,
      releaseOnly: false,
      size: '129.0 MB',
      fileSize: 135241355,
      fileSizeFormatted: '129.0 MB',
      shortCode: '88107',
      shortPath: 'tv.vndns.net/88107',
      ultraShortPath: 'tv.vndns.net/7',
      aftvCode: null,
      category: 'Media Center',
      featured: true,
      preConfigured: true,
      presetSummary:
        'Kodi 19.5 Matrix tích hợp sẵn giao diện Netflix Titan BINGIE MOD v2.1.1 (Hero Spotlight + 8 hàng poster) & KV-Netflix 4K (129.0 MB · targetSDK 29 · v1+v2) — tải cài là xem ngay.',
      presetSummary_vi:
        'Kodi 19.5 Matrix tích hợp sẵn giao diện Netflix Titan BINGIE MOD v2.1.1 (Hero Spotlight + 8 hàng poster) & KV-Netflix 4K (129.0 MB · targetSDK 29 · v1+v2) — tải cài là xem ngay.',
      presetSummary_en:
        'Zero-setup Kodi 19.5 Matrix (129.0 MB · targetSDK 29 · v1+v2 sig) with authentic Netflix Titan BINGIE MOD v2.1.1 skin & live KV-Netflix 4K Spotlight/hubs for Android 5–10 TVs.',
      description:
        'Phiên bản Kodi tối ưu cho Smart TV / Android TV Box đời cũ (Android 5.0–10.0). Mặc định cài Kodi 19.5 Matrix đóng gói sẵn giao diện Netflix Titan BINGIE MOD (skin.titan.bingie.mod v2.1.1) với Hero Spotlight đầu trang, 8 hàng poster Trang chủ, Hub Phim Lẻ / Phim Bộ / Mới & Phổ Biến, Tìm kiếm KV-Netflix và Addon plugin.video.kvnetflix tự kích hoạt — mở lên là xem ngay không cần thao tác thêm. Nếu máy bộ nhớ quá ít, có thể chọn bản Kodi 18.9 Leia gốc 60.6 MB bên dưới.',
      description_vi:
        'Phiên bản Kodi tối ưu cho Smart TV / Android TV Box đời cũ (Android 5.0–10.0). Mặc định cài Kodi 19.5 Matrix đóng gói sẵn giao diện Netflix Titan BINGIE MOD (skin.titan.bingie.mod v2.1.1) với Hero Spotlight đầu trang, 8 hàng poster Trang chủ, Hub Phim Lẻ / Phim Bộ / Mới & Phổ Biến, Tìm kiếm KV-Netflix và Addon plugin.video.kvnetflix tự kích hoạt — mở lên là xem ngay không cần thao tác thêm. Nếu máy bộ nhớ quá ít, có thể chọn bản Kodi 18.9 Leia gốc 60.6 MB bên dưới.',
      description_en:
        'Pre-configured Kodi builds tailored for older Android 5.0–10.0 TVs. Defaults to Kodi 19.5 Matrix (129.0 MB · targetSDK 29 · v1+v2 signature) with authentic Netflix Titan BINGIE MOD v2.1.1 skin pre-installed & active by default, Hero Spotlight, 8 KV-Netflix 4K Home rows, Hubs & Search — zero user setup required.',
      notes_vi:
        'Dành cho TV Android 5–9 cũ hoặc lỗi khi cài Kodi 21: (1) Nếu trước đó từng cài bản Kodi khác chữ ký, hãy bấm "Gỡ Kodi cũ / xung đột" trước; (2) Bấm "Xóa bộ nhớ tạm APK" & vào Cài đặt TV → Bộ nhớ → Xóa dữ liệu bộ nhớ đệm để trống ≥ 600–750 MB; (3) Bản 19.5 Matrix mặc định đã cài sẵn giao diện Netflix Titan BINGIE MOD + KV-Netflix; nếu TV quá thiếu bộ nhớ, hãy thử bản 18.9 Leia 60.6 MB hoặc dùng KV-Netflix TV (mã 88104 · 16.6 MB).',
      notes_en:
        'Built for older Android 5–9 TVs where Kodi 21 fails: (1) Tap "Uninstall Old / Conflicting Kodi" first if an earlier differently-signed build exists; (2) Tap "Clear APK Cache" and clear TV Cached Data under Settings → Storage to leave ≥ 600–750 MB free; (3) Default 19.5 Matrix includes pre-installed Netflix Titan BINGIE MOD + KV-Netflix; if storage is still too tight, try 18.9 Leia (60.6 MB) or lightweight KV-Netflix TV (code 88104 · 16.6 MB).',
      presetFeatures: [
        'Kodi 19.5 Matrix tích hợp sẵn giao diện Netflix Titan BINGIE MOD (v2.1.1) & Hero Spotlight + 8 hàng Poster KV-Netflix 4K — mở lên xem ngay',
        'Target SDK 29 & chữ ký v1+v2 tương thích cao cho TV Android 5.0–10.0 cũ không nhận bản SDK 34 / v3',
        'Addon plugin.video.kvnetflix tự động bật sẵn kèm proxy HLS Vietsub & đệm 64 MB, bỏ qua bước chào mừng — 0 thao tác cài thêm',
        'Tự động chuyển sang giao diện Netflix nếu nâng cấp từ bản 19.5 cũ, kèm tùy chọn Kodi 20.5 hoặc 18.9 Leia siêu nhẹ (60.6 MB)',
      ],
      presetFeatures_vi: [
        'Kodi 19.5 Matrix tích hợp sẵn giao diện Netflix Titan BINGIE MOD (v2.1.1) & Hero Spotlight + 8 hàng Poster KV-Netflix 4K — mở lên xem ngay',
        'Target SDK 29 & chữ ký v1+v2 tương thích cao cho TV Android 5.0–10.0 cũ không nhận bản SDK 34 / v3',
        'Addon plugin.video.kvnetflix tự động bật sẵn kèm proxy HLS Vietsub & đệm 64 MB, bỏ qua bước chào mừng — 0 thao tác cài thêm',
        'Tự động chuyển sang giao diện Netflix nếu nâng cấp từ bản 19.5 cũ, kèm tùy chọn Kodi 20.5 hoặc 18.9 Leia siêu nhẹ (60.6 MB)',
      ],
      presetFeatures_en: [
        'Kodi 19.5 Matrix pre-configured with authentic Netflix Titan BINGIE MOD (v2.1.1) skin, Hero Spotlight & 8 KV-Netflix 4K rows — zero setup',
        'Target SDK 29 & v1+v2 signature for older Android 5.0–10.0 TVs that reject Android 14 / v3 builds',
        'Auto-enabled plugin.video.kvnetflix + Vietsub HLS proxy + 64 MB buffer with first-run wizards bypassed',
        'Auto-switches existing 19.5 upgrades to Bingie layout; includes 1-click switch to Kodi 20.5 or ultra-slim 18.9 Leia (60.6 MB)',
      ],
      color: '#0EA5E9',
      iconType: 'kodi',
      downloads: 0,
      rating: '4.8',
      minAndroid: 'Android TV 5.0–10.0 (targetSDK 29)',
      arch: 'ARMv7 32-bit (Netflix Bingie · v1+v2 signing)',
      sha256: '45dcd989b3ed647bb7b0dbf3e2b5a4bd6b4fc2af73ee0f4c8d3e8e7863878e84',
      signingCertSha256: 'c918fa005aa5fe06d860930f5c42e3e6a9ec99b3166f12179e40773b6d4bedfd',
      apkFileName: 'kodi-legacy.apk',
      presetFileName: null,
      apkUrl: 'https://tv.vndns.net/uploads/kodi-legacy.apk',
      backupApkUrl:
        'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kodi-legacy.apk',
      presetUrl: 'https://tv.vndns.net/api/download/kodi-kv?type=preset',
      changelog_vi:
        '• Tích hợp sẵn giao diện Netflix Titan BINGIE MOD thật (skin.titan.bingie.mod v2.1.1 + 33 addon phụ trợ) kích hoạt mặc định ngay trên Kodi 19.5 Matrix (129.0 MB · targetSDK 29 · v1+v2)\n• Kết nối sẵn Hero Spotlight, 8 hàng poster Trang chủ, Hub Phim Lẻ / Phim Bộ / Mới & Phổ Biến và Tìm kiếm thẳng tới KV-Netflix 4K\n• Tự động chuyển sang giao diện Bingie cho TV nâng cấp đè từ bản Kodi 19.5 trước đó',
      changelog_en:
        '• Bundled authentic Netflix Titan BINGIE MOD skin (skin.titan.bingie.mod v2.1.1 + 33 dependencies) enabled by default on Kodi 19.5 Matrix (129.0 MB · targetSDK 29 · v1+v2)\n• Pre-wired Hero Spotlight, 8 Home rows, Movie/TV/New Hubs & Bingie Search directly to live KV-Netflix 4K feeds\n• Seamless auto-switch to Netflix Bingie on in-place upgrade over earlier Kodi 19.5 builds',
      apkVariants: [
        {
          id: 'matrix19-armv7',
          recommended: true,
          label_vi: 'Kodi 19.5 Matrix · Netflix Bingie Cài Sẵn (Mặc định · 129.0 MB)',
          label_en: 'Kodi 19.5 Matrix · Pre-Set Netflix Bingie (Default · 129.0 MB)',
          hint_vi:
            'Cài xong là có sẵn giao diện Netflix Titan BINGIE MOD & KV-Netflix 4K, targetSDK 29 + chữ ký v1+v2 cho Android 5–10.',
          hint_en:
            'Zero-setup Netflix Titan BINGIE MOD & KV-Netflix 4K built in; targetSDK 29 + v1+v2 signature for Android 5–10.',
          arch: 'armeabi-v7a',
          version: '19.5-Matrix',
          versionCode: 1905000,
          size: '129.0 MB',
          fileSize: 135241355,
          apkFileName: 'kodi-legacy.apk',
          sha256: '45dcd989b3ed647bb7b0dbf3e2b5a4bd6b4fc2af73ee0f4c8d3e8e7863878e84',
          signingCertSha256:
            'c918fa005aa5fe06d860930f5c42e3e6a9ec99b3166f12179e40773b6d4bedfd',
          apkUrl: 'https://tv.vndns.net/uploads/kodi-legacy.apk',
          backupApkUrl:
            'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kodi-legacy.apk',
        },
        {
          id: 'nexus20-armv7',
          recommended: false,
          label_vi: 'Kodi 20.5 Nexus · Cài Sẵn Netflix + KV-Netflix (68.7 MB)',
          label_en: 'Kodi 20.5 Nexus · Pre-Set Netflix + KV-Netflix (68.7 MB)',
          hint_vi:
            'Phiên bản Cài Sẵn trung gian (targetSDK 33, nhẹ hơn 19.5 khoảng 4 MB).',
          hint_en:
            'Pre-configured mid-generation build (targetSDK 33, ~4 MB smaller than 19.5).',
          arch: 'armeabi-v7a',
          version: '20.5-Nexus',
          versionCode: 2005000,
          size: '68.7 MB',
          fileSize: 72064342,
          apkFileName: 'kodi-kv-20-armv7.apk',
          sha256: '2d3988d14b27b7af6d6ebc81d184b1cc7241757e7a98ac6db13c54ea52104c78',
          signingCertSha256:
            'c918fa005aa5fe06d860930f5c42e3e6a9ec99b3166f12179e40773b6d4bedfd',
          apkUrl: 'https://tv.vndns.net/uploads/kodi-kv-20-armv7.apk',
          backupApkUrl:
            'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kodi-kv-20-armv7.apk',
        },
        {
          id: 'leia18-armv7',
          recommended: false,
          label_vi: 'Kodi 18.9 Leia · Gốc siêu nhẹ Android 5–9 (60.6 MB)',
          label_en: 'Kodi 18.9 Leia · Stock Ultra-Light Android 5–9 (60.6 MB)',
          hint_vi:
            'Bản gốc nhẹ nhất (60.6 MB · targetSDK 28 · chữ ký v1 XBMC), chỉ dùng nếu bản 19.5 & 20.5 đều không cài được do thiếu bộ nhớ (không có KV-Netflix Python 3).',
          hint_en:
            'Smallest stock build (60.6 MB · targetSDK 28 · XBMC v1 sig), fallback only if 19.5 & 20.5 fail due to tight storage (Python 2 only, no KV-Netflix addon).',
          arch: 'armeabi-v7a',
          version: '18.9-Leia',
          versionCode: 1809000,
          size: '60.6 MB',
          fileSize: 63510297,
          apkFileName: 'kodi-kv-18-armv7.apk',
          sha256: '2e39effb4831727910ec481727f588f432ac9f48e3e76cdf99d53da0ecb9da9e',
          signingCertSha256:
            'f517b44b5db5e62a6c1ec55ba47526db7de0d61f6ba26a7987520e293499b8d5',
          apkUrl: 'https://tv.vndns.net/uploads/kodi-kv-18-armv7.apk',
          backupApkUrl:
            'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kodi-kv-18-armv7.apk',
        },
      ],
      updatedAt: new Date(now.getTime()).toISOString(),
    },
    {
      id: 'cloudstream-kv',
      name: 'CloudStream 3',
      edition: 'Bản tích hợp sẵn (KV-Netflix 4K VIP)',
      edition_vi: 'Bản tích hợp sẵn (KV-Netflix 4K VIP)',
      edition_en: 'KV-PreSetup (KV-Netflix 4K VIP)',
      packageName: 'com.lagradost.cloudstream3',
      version: '4.8.0-kv',
      versionCode: 68,
      releaseOnly: false,
      size: '68.8 MB',
      fileSize: 72118774,
      fileSizeFormatted: '68.8 MB',
      shortCode: '88103',
      shortPath: 'tv.vndns.net/88103',
      ultraShortPath: 'tv.vndns.net/3',
      aftvCode: '1037083',
      category: 'Streaming',
      featured: true,
      preConfigured: true,
      presetSummary:
        'Tích hợp sẵn nguồn phim KV-Netflix 4K VIP (n.khoavo.vndns.net), loại bỏ hoàn toàn lỗi nguồn bên thứ ba',
      presetSummary_vi:
        'Tích hợp sẵn nguồn phim KV-Netflix 4K VIP (n.khoavo.vndns.net), loại bỏ hoàn toàn lỗi nguồn bên thứ ba',
      presetSummary_en:
        'Pre-configured with KV-Netflix 4K VIP (n.khoavo.vndns.net), zero broken 3rd-party scrapers',
      description:
        'Bản dựng tối ưu hóa riêng cho hệ sinh thái KV: Cài sẵn plugin mở rộng KV-Netflix VIP tốc độ cao, hỗ trợ chuẩn 4K HDR10, âm thanh 5.1 và phụ đề Vietsub đồng bộ.',
      description_vi:
        'Bản dựng tối ưu hóa riêng cho hệ sinh thái KV: Cài sẵn plugin mở rộng KV-Netflix VIP tốc độ cao, hỗ trợ chuẩn 4K HDR10, âm thanh 5.1 và phụ đề Vietsub đồng bộ.',
      description_en:
        'Custom-engineered for the KV ecosystem: Pre-loaded with private high-speed KV-Netflix VIP extension, 4K HDR10, 5.1 surround audio, and synchronized Vietsub.',
      presetFeatures: [
        'Tích hợp sẵn tiện ích mở rộng KV-Netflix (n.khoavo.vndns.net)',
        'Nguồn phim Full HD / 4K HDR10 riêng không bị chặn hay giật lag',
        'Tự động đồng bộ kho phim mới nhất với hệ thống KV-Netflix',
        'Kèm file cấu hình Pre-Set backup (.json) khôi phục 1-chạm',
      ],
      presetFeatures_vi: [
        'Tích hợp sẵn tiện ích mở rộng KV-Netflix (n.khoavo.vndns.net)',
        'Nguồn phim Full HD / 4K HDR10 riêng không bị chặn hay giật lag',
        'Tự động đồng bộ kho phim mới nhất với hệ thống KV-Netflix',
        'Kèm file cấu hình Pre-Set backup (.json) khôi phục 1-chạm',
      ],
      presetFeatures_en: [
        'Pre-loaded with KV-Netflix VIP extension (n.khoavo.vndns.net)',
        'Dedicated Full HD / 4K HDR10 streams without ISP throttling or buffering',
        'Auto-syncs catalog directly with private KV-Netflix server',
        'Includes 1-click Pre-Set restore (.json) backup',
      ],
      color: '#6366F1',
      iconType: 'cloudstream',
      downloads: 952,
      rating: '5.0',
      minAndroid: 'Android TV 6.0+',
      arch: 'Universal (arm64-v8a, armeabi-v7a, x86, x86_64)',
      sha256: '9afb6d317b70ccd30a5b0eb8c7972c629d82c8c9beec5a25a3ba24dedf27e13c',
      signingCertSha256: 'e89668e5f473a3193e7d624d2d1679985ec8e612bce1bf969661634fd33e218b',
      apkFileName: 'cloudstream-kv.apk',
      presetFileName: null,
      apkUrl: 'https://tv.vndns.net/uploads/cloudstream-kv.apk',
      backupApkUrl:
        'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/cloudstream-kv.apk',
      presetUrl: 'https://n.khoavo.vndns.net/repo.json',
      updatedAt: new Date(now.getTime() - 1 * 86400000).toISOString(),
    },
    {
      id: 'kv-netflix',
      name: 'KV-Netflix',
      edition: 'Bản Release 1.4.7 · Sửa Lỗi Phát Lại Từ Đầu & Sidebar',
      edition_vi: 'Bản Release 1.4.7 · Sửa Lỗi Phát Lại Từ Đầu & Sidebar',
      edition_en: 'Release 1.4.7 · Playback Resume & Sidebar Collapse Fix',
      packageName: 'com.streamflow.tv',
      version: '1.4.7',
      versionCode: 118,
      releaseOnly: true,
      size: '16.7 MB',
      fileSize: 17503045,
      fileSizeFormatted: '16.7 MB',
      shortCode: '88104',
      shortPath: 'tv.vndns.net/88104',
      ultraShortPath: 'tv.vndns.net/4',
      aftvCode: '4523598',
      category: 'Originals & Cinema',
      featured: true,
      preConfigured: true,
      presetSummary:
        'Bản Release 1.4.7 chính thức · Khắc phục lỗi đang xem tự phát lại từ đầu & tự thu gọn thanh menu bên khi chọn nội dung chính',
      presetSummary_vi:
        'Bản Release 1.4.7 chính thức · Khắc phục lỗi đang xem tự phát lại từ đầu & tự thu gọn thanh menu bên khi chọn nội dung chính',
      presetSummary_en:
        'Official 1.4.7 Release · Fixes mid-playback restart-from-00:00 & keeps sidebar collapsed while browsing main panel',
      description:
        'Bản Release chính thức mới nhất của KV-Netflix Android TV (v1.4.7). Khắc phục triệt để lỗi đang xem phim tự quay lại từ đầu nhờ cơ chế giữ vị trí phát khi khôi phục ExoPlayer, tự làm mới link HLS hết hạn giữa chừng, bỏ tự bấm "Xem từ đầu" ở trình phát dự phòng và chặn tái tạo Activity khi điều khiển Bluetooth ngủ. Đồng thời sửa thanh menu bên tự thu gọn ngay khi chọn vào khu vực phim chính.',
      description_vi:
        'Bản Release chính thức mới nhất của KV-Netflix Android TV (v1.4.7). Khắc phục triệt để lỗi đang xem phim tự quay lại từ đầu nhờ cơ chế giữ vị trí phát khi khôi phục ExoPlayer, tự làm mới link HLS hết hạn giữa chừng, bỏ tự bấm "Xem từ đầu" ở trình phát dự phòng và chặn tái tạo Activity khi điều khiển Bluetooth ngủ. Đồng thời sửa thanh menu bên tự thu gọn ngay khi chọn vào khu vực phim chính.',
      description_en:
        'Latest signed Release build of KV-Netflix Android TV (v1.4.7). Fixes mid-movie restarts from 00:00 with position-preserving ExoPlayer recovery, 6x transient segment retries, automatic refresh of expired signed HLS URLs, embed JS fix, and TV configChanges hardening; also keeps the sidebar collapsed whenever focus is on the main content panel.',
      presetFeatures: [
        'Khôi phục phát lại đúng vị trí đang xem nếu mạng chập chờn hoặc link HLS hết hạn giữa phim',
        'Thanh menu bên tự động thu gọn mượt mà khi đang duyệt phim ở màn hình chính',
        'Điều hướng trực tiếp bằng remote D-Pad (không cần chuột bay), Widevine L1/L3 & HDR10',
        'Tích hợp kiểm tra & thông báo phiên bản mới ngay trên TV',
      ],
      presetFeatures_vi: [
        'Khôi phục phát lại đúng vị trí đang xem nếu mạng chập chờn hoặc link HLS hết hạn giữa phim',
        'Thanh menu bên tự động thu gọn mượt mà khi đang duyệt phim ở màn hình chính',
        'Điều hướng trực tiếp bằng remote D-Pad (không cần chuột bay), Widevine L1/L3 & HDR10',
        'Tích hợp kiểm tra & thông báo phiên bản mới ngay trên TV',
      ],
      presetFeatures_en: [
        'Position-preserving ExoPlayer error recovery & mid-stream URL refresh (no more restart from 00:00)',
        'Non-reflowing SideNavRail stays collapsed automatically while browsing the main panel',
        'Native D-Pad directional navigation, adaptive Widevine L1/L3 & 4K HDR10',
        'Supports automatic update detection from KV-Store TV',
      ],
      color: '#E50914',
      iconType: 'netflix',
      downloads: 1180,
      rating: '4.9',
      minAndroid: 'Android TV 7.0+',
      arch: 'Universal (arm64-v8a + armeabi-v7a)',
      sha256: '473448673006428afbc2e9f827a126f3f123dc2752e8af2e86c2e85012b1351a',
      signingCertSha256: 'c28246cb042c0706cfc0f87f15dfe2188eebf6a1db662928ce65d3310bb863a7',
      apkFileName: 'kv-netflix-tv.apk',
      presetFileName: null,
      apkUrl: 'https://tv.vndns.net/uploads/kv-netflix-tv.apk',
      backupApkUrl:
        'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kv-netflix-tv.apk',
      presetUrl: 'https://n.khoavo.vndns.net/repo.json',
      changelog_vi:
        '• Nâng cấp lên KV-Netflix Android TV Release 1.4.7 (versionCode 118 · 16.7 MB)\n• Sửa lỗi đang xem tự quay lại từ đầu: lưu & khôi phục vị trí phát ExoPlayer khi lỗi mạng/HLS, tự lấy lại link stream mới giữa phim, sửa JS embed không bấm "Xem từ đầu" & chặn reset Activity khi remote ngủ\n• Sửa lỗi thanh sidebar không chịu thu gọn khi đang chọn ở màn hình phim chính',
      changelog_en:
        '• Upgraded to KV-Netflix Android TV Release 1.4.7 (versionCode 118 · 16.7 MB)\n• Fixed playback suddenly restarting from 00:00: added position-preserving ExoPlayer recovery, expired HLS stream URL refresh, fixed embed auto-click JS & added full Android TV configChanges\n• Fixed sidebar staying expanded when focus/selection moves to the main panel',
      updatedAt: new Date(now.getTime()).toISOString(),
    },
    {
      id: 'kv-tube',
      name: 'KV-Tube',
      edition: 'Bản Chính Chủ KV · Không Quảng Cáo',
      edition_vi: 'Bản Chính Chủ KV · Không Quảng Cáo',
      edition_en: 'Official KV Client · Ad-Free TV',
      packageName: 'com.kvtube.tv',
      version: '1.2.7-tv',
      versionCode: 16,
      releaseOnly: true,
      size: '4.3 MB',
      fileSize: 4495403,
      fileSizeFormatted: '4.3 MB',
      shortCode: '88105',
      shortPath: 'tv.vndns.net/88105',
      ultraShortPath: 'tv.vndns.net/5',
      aftvCode: '3001533',
      category: 'Video & Music',
      featured: true,
      preConfigured: true,
      presetSummary:
        'KV-Tube Android TV v1.2.7-tv siêu nhẹ (4.3 MB): hỗ trợ TV cũ Android 5.0+, mở nhanh ~0.6s, Smart Buffer giới hạn RAM chống văng app.',
      presetSummary_vi:
        'KV-Tube Android TV v1.2.7-tv siêu nhẹ (4.3 MB): hỗ trợ TV cũ Android 5.0+, mở nhanh ~0.6s, Smart Buffer giới hạn RAM chống văng app.',
      presetSummary_en:
        'KV-Tube Android TV v1.2.7-tv ultra-light (4.3 MB): Android TV 5.0+, ~0.6s cold boot, bounded Smart Buffer preventing mid-playback crashes.',
      description:
        'Ứng dụng KV-Tube Android TV chính chủ phiên bản v1.2.7-tv (Compose for TV & Media3 ExoPlayer), thu gọn 75% dung lượng APK (17.1 MB còn 4.3 MB) chạy mượt trên TV cũ Android 5.0+ và TV ít RAM. Kết hợp khóa độ phân giải Smart Buffer (v1.2.6-tv) với giới hạn bộ nhớ nghiêm ngặt (14 MB cho TV RAM thấp, 28 MB cho TV 4 GB+), tự hạ độ phân giải/làm mới URL khi lỗi giữa chừng, tải trang chủ 3 giai đoạn và tiết kiệm RAM.',
      description_vi:
        'Ứng dụng KV-Tube Android TV chính chủ phiên bản v1.2.7-tv (Compose for TV & Media3 ExoPlayer), thu gọn 75% dung lượng APK (17.1 MB còn 4.3 MB) chạy mượt trên TV cũ Android 5.0+ và TV ít RAM. Kết hợp khóa độ phân giải Smart Buffer (v1.2.6-tv) với giới hạn bộ nhớ nghiêm ngặt (14 MB cho TV RAM thấp, 28 MB cho TV 4 GB+), tự hạ độ phân giải/làm mới URL khi lỗi giữa chừng, tải trang chủ 3 giai đoạn và tiết kiệm RAM.',
      description_en:
        'Official KV-Tube Android TV v1.2.7-tv (Compose for TV & Media3 ExoPlayer), shrunk 75% (17.1 MB to 4.3 MB) for fast startup on older Android TV 5.0+ and low-RAM devices. Combines v1.2.6-tv Smart Buffer resolution locking with strict memory caps (14 MB on low-RAM TVs, 28 MB on 4 GB+), mid-playback URL refresh & stall step-down, 3-stage progressive Home loading, and ON_STOP lifecycle cleanup.',
      presetFeatures: [
        'Siêu nhẹ 4.3 MB (−75%), hỗ trợ TV cũ Android 5.0+ (API 21+) & khởi động nhanh ~0.6s',
        'Smart Buffer giới hạn RAM (14 MB / 28 MB) chống tràn bộ nhớ & văng app khi xem lâu',
        'Khóa độ phân giải (4K/1440p/1080p/720p/480p), tự làm mới URL & tiếp tục đúng vị trí khi lỗi',
        'Kết nối sẵn máy chủ riêng u.khoavo.vndns.net & ghép đôi TV 6 số, chặn 100% quảng cáo',
      ],
      presetFeatures_vi: [
        'Siêu nhẹ 4.3 MB (−75%), hỗ trợ TV cũ Android 5.0+ (API 21+) & khởi động nhanh ~0.6s',
        'Smart Buffer giới hạn RAM (14 MB / 28 MB) chống tràn bộ nhớ & văng app khi xem lâu',
        'Khóa độ phân giải (4K/1440p/1080p/720p/480p), tự làm mới URL & tiếp tục đúng vị trí khi lỗi',
        'Kết nối sẵn máy chủ riêng u.khoavo.vndns.net & ghép đôi TV 6 số, chặn 100% quảng cáo',
      ],
      presetFeatures_en: [
        'Ultra-light 4.3 MB (−75%) with Android TV 5.0+ (API 21+) support & ~0.6s cold boot',
        'Strict byte-capped Smart Buffer (14 MB / 28 MB) prevents OOM/LMK kills on long videos',
        'Resolution locking (4K/1440p/1080p/720p/480p), mid-playback URL refresh & position resume',
        'Pre-connected private u.khoavo.vndns.net backend & 6-digit pairing, 100% ad-free',
      ],
      color: '#FF0033',
      iconType: 'tube',
      downloads: 812,
      rating: '5.0',
      minAndroid: 'Android TV 5.0+ (API 21+)',
      arch: 'Universal (arm64-v8a + armeabi-v7a + x86_64)',
      sha256: '2d1605ae8a6fb36bc54641eecab56fdb12b84f0d6771414ead7612618cff38de',
      signingCertSha256: '35949d057db1bde725379941c4d60408cdfe990828a0c2e6ff3e047992b1a552',
      apkFileName: 'kv-tube.apk',
      presetFileName: null,
      apkUrl: 'https://tv.vndns.net/uploads/kv-tube.apk',
      backupApkUrl:
        'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/kv-tube.apk',
      presetUrl: null,
      changelog_vi:
        '• Nâng cấp lên KV-Tube Android TV v1.2.7-tv (versionCode 16)\n• Thu gọn APK từ 17.1 MB xuống 4.3 MB (−75%) bằng R8, shrinkResources và hạ minSdk xuống API 21 (Android TV 5.0+)\n• Kết hợp Smart Buffer khóa độ phân giải (v1.2.6-tv) với trần bộ nhớ nghiêm ngặt (14 MB / 0s back-buffer trên TV RAM thấp, 28 MB / 4s trên TV 4 GB+), ưu tiên H.264/30fps trên TV yếu và bật decoder fallback\n• Sửa lỗi văng app khi phát lâu: bỏ logging mọi chunk mạng, giảm recomposition HUD, lưu tiến độ nền mỗi 30s, thêm ON_STOP cleanup và tự làm mới URL khi hết hạn\n• Tăng tốc mở app: tải trang chủ 3 giai đoạn, ảnh RGB_565 giảm kích thước, tắt prefetch khi rê D-pad và bỏ animation splash nặng',
      changelog_en:
        '• Upgraded to KV-Tube Android TV v1.2.7-tv (versionCode 16)\n• Shrunk APK from 17.1 MB to 4.3 MB (−75%) with R8, resource shrinking, core library desugaring, and minSdk 21 (Android TV 5.0+)\n• Merged v1.2.6-tv Smart Buffer resolution locking with strict memory caps (14 MB / 0s back-buffer on low-RAM TVs, 28 MB / 4s on 4 GB+), H.264/30fps auto cap, and decoder fallback\n• Fixed long-playback crashes/evictions: removed per-chunk HTTP logging, eliminated steady-state HUD recompositions, 30s background progress saves, ON_STOP cleanup, stall step-down, and mid-playback URL refresh + resume\n• Faster cold boot (~574 ms, ~59 MB PSS): 3-stage progressive Home feed, RGB_565 downsampled thumbnails, static splash, and removed D-pad hover prefetch storms',
      updatedAt: new Date(now.getTime()).toISOString(),
    },
    {
      id: 'smarttube-tv',
      name: 'SmartTube TV',
      edition: 'Bản Beta Chính Thức 32.83 · Vá Lỗi Quay Vòng SABR',
      edition_vi: 'Bản Beta Chính Thức 32.83 · Vá Lỗi Quay Vòng SABR',
      edition_en: 'Official Signed 32.83 Beta · SABR Spinner Fix',
      packageName: 'org.smarttube.beta',
      version: '32.83 Beta',
      versionCode: 2473,
      releaseOnly: false,
      size: '33.8 MB',
      fileSize: 35470951,
      fileSizeFormatted: '33.8 MB',
      shortCode: '88106',
      shortPath: 'tv.vndns.net/88106',
      ultraShortPath: 'tv.vndns.net/6',
      aftvCode: '6908499',
      category: 'Video & Music',
      featured: true,
      preConfigured: true,
      presetSummary:
        'Bản SmartTube 32.83 Beta chính thức từ Yurii L: vá lỗi quay vòng vô hạn SABR/PoToken & nhận cập nhật Beta mới nhất (32.84+).',
      presetSummary_vi:
        'Bản SmartTube 32.83 Beta chính thức từ Yurii L: vá lỗi quay vòng vô hạn SABR/PoToken & nhận cập nhật Beta mới nhất (32.84+).',
      presetSummary_en:
        'Official Yurii L signed SmartTube 32.83 Beta: fixes SABR/PoToken infinite buffering spinner & auto-updates on the Beta channel (32.84+).',
      description:
        'Bản SmartTube Beta 32.83 chính thức (chữ ký Yurii L) bổ sung các bản vá khôi phục lỗi quay vòng vô hạn SABR / PoToken và tải chậm sau 32.80, đồng thời tự động nhận bản cập nhật Beta mới nhất (32.84+) ngay trong ứng dụng.',
      description_vi:
        'Bản SmartTube Beta 32.83 chính thức (chữ ký Yurii L) bổ sung các bản vá khôi phục lỗi quay vòng vô hạn SABR / PoToken và tải chậm sau 32.80, đồng thời tự động nhận bản cập nhật Beta mới nhất (32.84+) ngay trong ứng dụng.',
      description_en:
        'Official unmodified SmartTube 32.83 Beta (Yurii L signed) containing post-32.80 SABR long-buffering recovery, PoToken cache fixes, player download retry patches, and Beta OTA updates (32.84+).',
      notes_vi:
        'Quan trọng khi video xoay vòng mãi trên TV: YouTube hiện chặn phát ẩn danh trên nhiều IP nhà mạng Việt Nam ("Sign in to confirm you\'re not a bot"), dù màn hình chính vẫn hiện thumbnail. Sau khi cài bản 32.83 Beta: (1) Đăng nhập tài khoản Google bên trong SmartTube, và (2) Nếu vẫn tải chậm trên TV cũ, vào Cài đặt → Chung → Cài đặt mạng (Network stack) chuyển sang OkHttp + bật Prefer IPv4 DNS — hoặc dùng KV-Tube TV v1.2.6-tv (mã 88105) phát ngay không cần đăng nhập.',
      notes_en:
        'Important if videos spin endlessly on your TV: YouTube currently blocks unauthenticated player requests on many ISP IPs ("Sign in to confirm you\'re not a bot") while still showing home thumbnails. After installing 32.83 Beta: (1) Sign in with a Google account inside SmartTube, and (2) If still slow on older TVs, switch Settings → General → Network settings → Network stack to OkHttp + enable Prefer IPv4 DNS — or use KV-Tube TV v1.2.6-tv (code 88105), which plays with no Google login required.',
      presetFeatures: [
        'Bản chính thức 32.83 Beta vá lỗi quay vòng SABR, PoToken & retry player từ Yurii L',
        'Nhận tự động các bản vá nóng 32.84+ trên kênh Beta ngay bên trong SmartTube',
        'Chặn 100% quảng cáo, SponsorBlock tự động bỏ qua giới thiệu & 4K60 HDR',
        'Hướng dẫn vượt chặn bot IP (đăng nhập Google + OkHttp / Prefer IPv4 DNS)',
      ],
      presetFeatures_vi: [
        'Bản chính thức 32.83 Beta vá lỗi quay vòng SABR, PoToken & retry player từ Yurii L',
        'Nhận tự động các bản vá nóng 32.84+ trên kênh Beta ngay bên trong SmartTube',
        'Chặn 100% quảng cáo, SponsorBlock tự động bỏ qua giới thiệu & 4K60 HDR',
        'Hướng dẫn vượt chặn bot IP (đăng nhập Google + OkHttp / Prefer IPv4 DNS)',
      ],
      presetFeatures_en: [
        'Official 32.83 Beta with SABR spinner recovery, PoToken cache fixes & player retry patches',
        'Auto-receives Beta OTA updates (32.84+) directly inside SmartTube',
        '100% ad-free YouTube, SponsorBlock auto-skip & 4K 60fps HDR10',
        'Includes Google Sign-in & OkHttp / Prefer IPv4 DNS setup guidance for ISP bot gates',
      ],
      color: '#FF0033',
      iconType: 'tube',
      downloads: 1420,
      rating: '5.0',
      minAndroid: 'Android TV 5.0+ (API 21+)',
      arch: 'Universal (arm64-v8a, armeabi-v7a, x86)',
      sha256: '8bf70f1b1342d5eb4aa21bacf7f137bc47855f4e6e497564de8182c6e479189f',
      signingCertSha256: '109735aa24fe85e2e1623ebb3b1ecc4bf4263f4c6374e4411d646bfa2eda482a',
      apkFileName: 'smarttube-tv.apk',
      presetFileName: null,
      apkUrl: 'https://tv.vndns.net/uploads/smarttube-tv.apk',
      backupApkUrl:
        'https://git.khoavo.myds.me/vndangkhoa/kv-tv/releases/download/v1.0.0/smarttube-tv.apk',
      presetUrl: null,
      changelog_vi:
        '• Nâng cấp lên SmartTube 32.83 Beta chính thức (org.smarttube.beta, versionCode 2473)\n• Bổ sung hàng loạt bản vá sau 32.80 khắc phục lỗi xoay vòng mãi không phát được (SABR long buffering, PoToken cache timeout, MediaServiceCore player retry)\n• Kênh Beta tự động cập nhật ngay lên 32.84+ khi phát hành\n• Bổ sung hướng dẫn đăng nhập Google + đổi OkHttp / Prefer IPv4 DNS khi IP bị YouTube kiểm tra bot',
      changelog_en:
        '• Upgraded to official Yurii L signed SmartTube 32.83 Beta (org.smarttube.beta, versionCode 2473)\n• Adds post-32.80 SABR long-buffering error recovery, PoToken cache timeout fix, and MediaServiceCore playerUrl retry fixes\n• Switches to Beta OTA channel to receive upcoming 32.84+ patches automatically\n• Documents Google Sign-in + OkHttp / Prefer IPv4 DNS workaround for ISP-level YouTube bot checks',
      updatedAt: new Date(now.getTime()).toISOString(),
    },
  ];

  const ads = [
    {
      id: 'ad-vip-box',
      title: 'KV-TV VIP Box Setup — Turn any Android TV into a 4K Cinema Hub',
      subtitle:
        'Pre-tuned Jellyfin, Kodi 21 Omega, CloudStream Vietsub & Ad-Free 4K60 SmartTube TV ready in 60 seconds.',
      badge: 'FEATURED',
      ctaText: 'Explore Pre-Set Apps',
      ctaUrl: '#catalog',
      gradient: 'linear-gradient(135deg, #00A4DC 0%, #6366F1 100%)',
      active: true,
      impressions: 4820,
      clicks: 612,
      createdAt: new Date(now.getTime() - 6 * 86400000).toISOString(),
    },
    {
      id: 'ad-vps-cdn',
      title: 'ThueVPSGiaRe High-Speed VN Edge CDN — 1Gbps Direct APK Downloads',
      subtitle:
        'Hosted on low-latency Vietnam NVMe VPS with instant AFTVnews Downloader short-codes (88101–88106).',
      badge: 'SPONSOR',
      ctaText: 'Test Speed',
      ctaUrl: '/tv',
      gradient: 'linear-gradient(135deg, #10B981 0%, #0EA5E9 100%)',
      active: true,
      impressions: 3190,
      clicks: 284,
      createdAt: new Date(now.getTime() - 5 * 86400000).toISOString(),
    },
    {
      id: 'ad-cloudstream-44',
      title: 'CloudStream KV-PreSetup v4.8 Released — KV-Netflix 4K VIP Provider',
      subtitle:
        'Includes KV-Netflix VIP repo, 4K Vietsub stream selector, and Cloudflare 1.1.1.1 DoH bypass.',
      badge: 'NEW RELEASE',
      ctaText: 'Code: 88103',
      ctaUrl: '/go/88103',
      gradient: 'linear-gradient(135deg, #6366F1 0%, #EC4899 100%)',
      active: true,
      impressions: 5410,
      clicks: 890,
      createdAt: new Date(now.getTime() - 2 * 86400000).toISOString(),
    },
  ];

  // Generate last 7 days of analytics
  const daily = [];
  const baseStats = [
    { tvViews: 310, webViews: 195, downloads: 184 },
    { tvViews: 345, webViews: 220, downloads: 215 },
    { tvViews: 390, webViews: 260, downloads: 248 },
    { tvViews: 412, webViews: 240, downloads: 269 },
    { tvViews: 468, webViews: 305, downloads: 312 },
    { tvViews: 520, webViews: 342, downloads: 364 },
    { tvViews: 485, webViews: 318, downloads: 339 },
  ];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const stat = baseStats[6 - i];
    daily.push({
      date: formatDateKey(d),
      tvViews: stat.tvViews,
      webViews: stat.webViews,
      downloads: stat.downloads,
    });
  }

  const logs = [
    {
      id: 'evt-seed-1',
      timestamp: new Date(now.getTime() - 18 * 60000).toISOString(),
      event: 'download',
      appId: 'smarttube-tv',
      appName: 'SmartTube TV (apk)',
      deviceType: 'tv',
      ip: '113.161.72.14',
      userAgent: 'Mozilla/5.0 (Linux; Android 11; MIBOX4 Build/RTM3.210722.001) TV Bro/2.0.1',
    },
    {
      id: 'evt-seed-2',
      timestamp: new Date(now.getTime() - 14 * 60000).toISOString(),
      event: 'download',
      appId: 'cloudstream-kv',
      appName: 'CloudStream 3 (apk)',
      deviceType: 'tv',
      ip: '27.72.98.210',
      userAgent: 'AFTVnews Downloader/1.4.4 (Android TV; BRAVIA 4K VH2)',
    },
    {
      id: 'evt-seed-3',
      timestamp: new Date(now.getTime() - 9 * 60000).toISOString(),
      event: 'download',
      appId: 'kv-netflix',
      appName: 'KV-Netflix (apk)',
      deviceType: 'tv',
      ip: '14.232.160.55',
      userAgent: 'Mozilla/5.0 (Linux; Android 12; Chromecast HD) AppleWebKit/537.36',
    },
    {
      id: 'evt-seed-4',
      timestamp: new Date(now.getTime() - 5 * 60000).toISOString(),
      event: 'view',
      appId: null,
      appName: 'Catalog View',
      deviceType: 'tv',
      ip: '171.244.18.92',
      userAgent: 'Mozilla/5.0 (Linux; Android 10; Shield Android TV) AppleWebKit/537.36',
    },
    {
      id: 'evt-seed-5',
      timestamp: new Date(now.getTime() - 2 * 60000).toISOString(),
      event: 'download',
      appId: 'jellyfin-kv',
      appName: 'Jellyfin TV (apk)',
      deviceType: 'desktop',
      ip: '118.69.54.101',
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130.0.0.0 Safari/537.36',
    },
  ];

  // Default credentials: vndangkhoa / thieugia
  const admin = {
    username: 'vndangkhoa',
    passwordHash: hashPassword('thieugia'),
    totpSecret: 'KVKVTVSTORETWOFASECRETBASE32AABB',
    totpEnabled: true,
    updatedAt: now.toISOString(),
  };

  return {
    storeInfo: {
      name: 'KV-TV App Store',
      domain: 'https://tv.vndns.net',
      downloaderCodePrefix: '88',
      version: '1.1.0',
    },
    categories: ['All', 'Media Center', 'Streaming', 'Originals & Cinema', 'Video & Music'],
    apps,
    ads,
    admin,
    analytics: {
      daily,
      logs,
    },
  };
}

/**
 * Write store JSON atomically via temp file + rename so bind-mounted files owned by root in
 * previous Docker runs can be cleanly replaced whenever the parent directory is writable.
 * @param {object} data
 */
function writeStoreAtomic(data) {
  const tmpPath = `${STORE_PATH}.tmp-${process.pid}`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

/**
 * Ensure `data/` and `uploads/` directories exist, and seed `data/store.json` if missing or forced.
 * @param {boolean} [force=false]
 * @returns {object} Loaded or newly seeded store object
 */
function ensureSeeded(force = false) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  if (!force && fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.apps) && parsed.admin) {
        const canonical = createInitialStoreData();
        let updated = false;
        if (parsed.admin.username === 'admin') {
          parsed.admin = canonical.admin;
          updated = true;
        }
        if (!parsed.storeInfo || parsed.storeInfo.version !== canonical.storeInfo.version) {
          parsed.storeInfo = {
            ...(parsed.storeInfo || {}),
            ...canonical.storeInfo,
          };
          updated = true;
        }
        for (const seedApp of canonical.apps) {
          const existing = parsed.apps.find((a) => a.id === seedApp.id);
          if (existing) {
            if (existing.shortPath !== seedApp.shortPath) {
              existing.shortPath = seedApp.shortPath;
              updated = true;
            }
            if (existing.ultraShortPath !== seedApp.ultraShortPath) {
              existing.ultraShortPath = seedApp.ultraShortPath;
              updated = true;
            }
            if (existing.aftvCode === undefined) {
              existing.aftvCode = seedApp.aftvCode ?? null;
              updated = true;
            } else if (seedApp.aftvCode && existing.aftvCode !== seedApp.aftvCode) {
              existing.aftvCode = seedApp.aftvCode;
              updated = true;
            }
          }
          const needsPrimaryVpsSync =
            existing &&
            (!existing.apkFileName ||
              !existing.backupApkUrl ||
              existing.sha256 !== seedApp.sha256 ||
              existing.versionCode !== seedApp.versionCode ||
              existing.fileSize !== seedApp.fileSize ||
              Boolean(existing.releaseOnly) !== Boolean(seedApp.releaseOnly) ||
              existing.signingCertSha256 !== seedApp.signingCertSha256 ||
              existing.changelog_en !== seedApp.changelog_en ||
              JSON.stringify(existing.apkVariants || null) !==
                JSON.stringify(seedApp.apkVariants || null) ||
              (typeof existing.apkUrl === 'string' &&
                existing.apkUrl.includes('git.khoavo.myds.me')));

          if (existing && needsPrimaryVpsSync) {
            const fieldsToSync = [
              'apkFileName',
              'apkUrl',
              'backupApkUrl',
              'apkVariants',
              'packageName',
              'version',
              'versionCode',
              'releaseOnly',
              'size',
              'fileSize',
              'fileSizeFormatted',
              'sha256',
              'signingCertSha256',
              'minAndroid',
              'arch',
              'shortPath',
              'ultraShortPath',
              'presetUrl',
              'color',
              'rating',
              'notes_vi',
              'notes_en',
              'changelog_vi',
              'changelog_en',
              'updatedAt',
              'edition',
              'edition_vi',
              'edition_en',
              'presetSummary',
              'presetSummary_vi',
              'presetSummary_en',
              'description',
              'description_vi',
              'description_en',
              'presetFeatures',
              'presetFeatures_vi',
              'presetFeatures_en',
            ];
            for (const f of fieldsToSync) {
              if (JSON.stringify(existing[f]) !== JSON.stringify(seedApp[f])) {
                existing[f] = seedApp[f];
                updated = true;
              }
            }
          } else if (!existing) {
            parsed.apps.push(seedApp);
            updated = true;
          }
        }
        if (updated) {
          try {
            writeStoreAtomic(parsed);
          } catch {
            // Ignore write errors if read-only filesystem
          }
        }
        return parsed;
      }
    } catch {
      // Fall through to re-seed if file is corrupted
    }
  }

  const initialData = createInitialStoreData();
  writeStoreAtomic(initialData);
  return initialData;
}

module.exports = {
  DATA_DIR,
  UPLOADS_DIR,
  STORE_PATH,
  formatDateKey,
  createInitialStoreData,
  ensureSeeded,
};
