import { flatRecommended } from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**', 'dist-server/**', 'node_modules/**'],
  },
  {
    files: ['**/*.rules'],
    ...flatRecommended,
  },
];
