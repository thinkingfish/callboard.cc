export const site = {
  title: 'Callboard',
  description: 'Callboard coordinates coding agents: review handoffs, scoped delegation, and the decisions that stay with the developer.',
  url: 'https://callboard.cc',
  repository: 'https://github.com/thinkingfish/callboard',
  source: 'https://github.com/thinkingfish/callboard.cc',
  revision: '0bdf4cee213e22ae38ec950edb94fc34de4f2407',
  copyright: '© 2026 Yao Yue',
  contentLicense: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  codeLicense: { name: 'MIT License', url: 'https://github.com/thinkingfish/callboard.cc/blob/main/LICENSE-MIT' },
};

/** Plain-text notice for the machine-readable outputs (llms files, RSS). */
export const licenseNotice = `${site.copyright}. The writing and illustrations are licensed under ${site.contentLicense.name} (${site.contentLicense.url}); credit Yao Yue and link to ${site.url}. The site's code is under the ${site.codeLicense.name} (${site.codeLicense.url}).`;
