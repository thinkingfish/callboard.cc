export const site = {
  title: 'Callboard',
  description: 'Callboard coordinates coding agents: review handoffs, scoped delegation, and the decisions that stay with the developer.',
  url: 'https://callboard.cc',
  repository: 'https://github.com/thinkingfish/callboard',
  source: 'https://github.com/thinkingfish/callboard.cc',
  revision: '7844e898c98b44a6aa89abf0e03b7773ed90d2ec',
  copyright: '© 2026 Yao Yue',
  contentLicense: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  codeLicense: { name: 'MIT License', url: 'https://github.com/thinkingfish/callboard.cc/blob/main/LICENSE-MIT' },
};

/**
 * What a guide's page may load: its own script, styles, and images, and nothing
 * else. No connection, no form, and no other site. scripts/check-dist.mjs holds
 * its own copy, so a change here has to be made twice, on purpose.
 */
export const guidePolicy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'";

/** Plain-text notice for the machine-readable outputs (llms files, RSS). */
export const licenseNotice = `${site.copyright}. The writing and illustrations are licensed under ${site.contentLicense.name} (${site.contentLicense.url}); credit Yao Yue and link to ${site.url}. The site's code is under the ${site.codeLicense.name} (${site.codeLicense.url}).`;
