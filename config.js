// ============================================================================
// КОНФИГУРАЦИЯ САЙТА-БИО
// Здесь можно легко поменять аватарку, ссылки, кошелёк Monero и настройки сцены
// ============================================================================

window.SITE_CONFIG = {
  // Путь к файлу аватарки (при замене файла просто укажи новое имя)
  avatar: './photo_2025-07-10_19-02-28.jpg',

  // Настройки наложения аватарки на 3D-спутник:
  // opacity: прозрачность (от 0.0 до 1.0) — как сильно просвечивает рельеф камня
  // scale: размер проекции на сфере (меньше = крупнее, больше = компактнее в центре)
  avatarOpacity: 0.86,
  avatarScale: 1.06,

  // Звуковые эффекты при ударе астероидов и взрыве (синтезируются процедурно)
  enableSound: true,

  // Осколки-соцсети (появляются после разрушения спутника)
  // action: 'link' — открывает ссылку в новой вкладке
  // action: 'copy' — копирует значение (например, адрес кошелька или ник) в буфер обмена
  socials: [
    {
      id: 'steam',
      label: 'STEAM',
      action: 'link',
      value: 'https://steamcommunity.com/id/hochu_burger/',
      accent: '#ff9640',
      // Позиция осколка в 3D после разлёта и смещение карточки (в стиле скетча)
      shardPos: [-1.55, 1.38, 0.35],
      cardOffset: [-195, -75]
    },
    {
      id: 'discord',
      label: 'DISCORD',
      action: 'copy', // Можно поменять на 'link', если вставишь ссылку https://discord.gg/...
      value: 'juushimatsu',
      copyHint: 'TAG COPIED',
      accent: '#8ea1ff',
      shardPos: [1.75, 0.88, 0.45],
      cardOffset: [215, -95]
    },
    {
      id: 'telegram',
      label: 'TELEGRAM',
      action: 'link',
      value: 'https://t.me/XJEIE9BE',
      accent: '#38bdf8',
      shardPos: [-1.25, -1.22, 0.55],
      cardOffset: [-215, -18]
    },
    {
      id: 'github',
      label: 'GITHUB',
      action: 'link',
      value: 'https://github.com/juushimatsu',
      accent: '#d8e2ef',
      shardPos: [1.58, -1.28, 0.3],
      cardOffset: [215, 22]
    },
    {
      id: 'music',
      label: 'MUSIC',
      action: 'link',
      value: 'https://link.tryliner.fun/profile?id=juushimatsu',
      accent: '#f472b6',
      shardPos: [0.18, -1.68, 0.52],
      cardOffset: [0, 112]
    }
  ]
};
