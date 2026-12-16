import stylelint from 'stylelint'

const ruleName = 'local/source-limits'
const limits = stylelint.createPlugin(ruleName, () => (root, result) => {
  function report(node, message) {
    stylelint.utils.report({ ruleName, result, node, message })
  }
  root.walkComments((comment) => report(comment, 'Remove CSS comments.'))
  if (root.source.end.line > 250)
    report(root, 'Split stylesheets longer than 250 lines.')
})
limits.rule.ruleName = ruleName

export default {
  extends: ['stylelint-config-standard'],
  overrides: [{ files: ['**/*.astro'], customSyntax: 'postcss-html' }],
  plugins: [limits],
  rules: {
    [ruleName]: true,
    'import-notation': 'string',
    'selector-pseudo-class-no-unknown': [
      true,
      { ignorePseudoClasses: ['global'] },
    ],
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'theme',
          'source',
          'utility',
          'variant',
          'custom-variant',
          'apply',
          'reference',
          'plugin',
          'config',
        ],
      },
    ],
  },
}
