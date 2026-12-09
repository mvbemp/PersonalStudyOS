// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // Matn faqat ilova shrifti (Inter) bilan chiqsin — DESIGN_SYSTEM.md, 3-bo'lim
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/ui/Text.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: ['Text', 'TextInput'],
              message: "Text va TextInput '@/components/ui/Text' dan olinadi (Inter shrifti).",
            },
          ],
        },
      ],
    },
  },
]);
