import vue from 'eslint-plugin-vue';
export default [
  ...vue.configs['flat/essential'],
  {
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-unreachable': 'error',
      'no-dupe-keys': 'error',
      'no-constant-condition': 'error',
    },
  },
];
