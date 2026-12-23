import vue from 'eslint-plugin-vue';
export default [
  { ignores: ['frontend/dist/**'] },
  ...vue.configs['flat/essential'],
  {
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', ignoreRestSiblings: true }],
      'no-unreachable': 'error',
      'no-dupe-keys': 'error',
      'no-constant-condition': 'error',
    },
  },
];
