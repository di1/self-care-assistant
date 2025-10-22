module.exports = {
  extends: [
    'react-app',
    'react-app/jest'
  ],
  rules: {
    // Relax some rules for development
    '@typescript-eslint/no-unused-vars': 'warn',
    'no-unused-vars': 'warn'
  }
};