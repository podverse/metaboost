import eslint from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from 'eslint-plugin-storybook';
import globals from 'globals';
import { dirname } from 'path';
import tseslint from 'typescript-eslint';
import { fileURLToPath } from 'url';

import noConfigEnvDefault from './eslint-rules/no-config-env-default.mjs';
import noDefaultExport from './eslint-rules/no-default-export.mjs';
import requireRelativeJsExtension from './eslint-rules/require-relative-js-extension.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.es2022,
      },
      parserOptions: {
        tsconfigRootDir: __dirname,
      },
    },
    plugins: {
      'simple-import-sort': simpleImportSort,
    },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      curly: ['error', 'all'],
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-non-null-assertion': 'warn',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
          fixStyle: 'separate-type-imports',
          disallowTypeAnnotations: false,
        },
      ],
      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            ['^node:'],
            ['^(?!@metaboost/)[@a-zA-Z0-9]'],
            ['^@metaboost/'],
            ['^\\.'],
            ['^.+\\.(css|scss|sass)$'],
          ],
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.js', 'scripts/**/*.mjs', 'scripts/**/*.cjs'],
    rules: {
      'no-console': 'off',
    },
  },
  {
    files: ['tools/**/*.js', 'tools/**/*.mjs', 'tools/**/*.cjs'],
    rules: {
      'no-console': 'off',
    },
  },
  {
    files: ['**/*.test.ts', '**/*.spec.ts', '**/test/**/*.ts', '**/e2e/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      'no-empty-pattern': 'off',
    },
  },
  {
    files: [
      'packages/**/*.{ts,tsx}',
      'apps/api/**/*.{ts,tsx}',
      'apps/management-api/**/*.{ts,tsx}',
      'apps/web/sidecar/**/*.{ts,tsx}',
      'apps/management-web/sidecar/**/*.{ts,tsx}',
      'tools/**/*.{ts,tsx}',
      'scripts/**/*.{ts,mts}',
    ],
    plugins: {
      nodeNextRelativeImports: {
        rules: {
          'require-relative-js-extension': requireRelativeJsExtension,
        },
      },
    },
    rules: {
      'nodeNextRelativeImports/require-relative-js-extension': 'error',
    },
  },
  {
    files: ['packages/ui/**/*.{ts,tsx}'],
    rules: {
      'nodeNextRelativeImports/require-relative-js-extension': 'off',
    },
  },
  {
    files: [
      'apps/web/src/**/*.{ts,tsx}',
      'apps/management-web/src/**/*.{ts,tsx}',
      'apps/web/e2e/**/*.{ts,tsx}',
      'apps/management-web/e2e/**/*.{ts,tsx}',
    ],
    plugins: {
      nodeNextRelativeImports: {
        rules: {
          'require-relative-js-extension': requireRelativeJsExtension,
        },
      },
    },
    rules: {
      'nodeNextRelativeImports/require-relative-js-extension': 'off',
    },
  },
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/.next/**',
      '**/*.js',
      '**/*.d.ts',
      '**/.llm/**',
      '**/*.md',
      '**/*.mdc',
      'org-shared/**',
    ],
  },
  {
    files: [
      'apps/api/**/*.{ts,tsx}',
      'apps/management-api/**/*.{ts,tsx}',
      'apps/web/**/*.{ts,tsx}',
      'apps/management-web/**/*.{ts,tsx}',
      'packages/**/*.{ts,tsx}',
    ],
    rules: {
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
    },
  },
  {
    files: ['**/*.{ts,tsx,mjs,cjs}'],
    ignores: [
      '**/{page,layout,template,default,error,loading,not-found,global-error,forbidden,unauthorized,robots,sitemap,manifest}.{ts,tsx}',
      '**/{icon,opengraph-image,twitter-image}.{ts,tsx,js}',
      '**/*.stories.{ts,tsx}',
      '**/.storybook/**',
      '**/*.config.{ts,tsx,js,mjs,cjs}',
      '**/middleware.ts',
      '**/i18n/request.ts',
      '**/global-setup.mjs',
      'scripts/e2e-html-steps-reporter.ts',
      'eslint-rules/**',
    ],
    plugins: {
      localExports: {
        rules: {
          'no-default-export': noDefaultExport,
        },
      },
    },
    rules: {
      'localExports/no-default-export': 'error',
    },
  },
  {
    files: ['**/*.{ts,tsx,mjs,cjs}'],
    ignores: [
      'packages/helpers-requests/src/request.ts',
      'packages/helpers/src/http/fetchWithTimeout.ts',
      'apps/api/src/lib/rss-safe-fetch.ts',
      'scripts/i18n/weblate/configure.mjs',
      'scripts/i18n/weblate/seed-originals.mjs',
    ],
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'fetch',
          message:
            'Use the shared request helper. The ignored files are the helper itself or an allowed caller.',
        },
      ],
    },
  },
  {
    files: ['**/config/index.ts'],
    plugins: {
      configEnv: {
        rules: {
          'no-config-env-default': noConfigEnvDefault,
        },
      },
    },
    rules: {
      'configEnv/no-config-env-default': 'error',
    },
  },

  eslintConfigPrettier,
  {
    rules: {
      semi: ['error', 'always'],
    },
  },
  storybook.configs['flat/recommended']
);
