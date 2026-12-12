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
  // Type assertions: MetaBoost API.
  // A source scan on Dec 12, 2026 found about 142 `as Type` hits here, including tests.
  // `as const` stays allowed. Uncomment this block in its own pull request.
  // {
  //   files: [
  //     'apps/api/**/*.{ts,tsx}',
  //   ],
  //   rules: {
  //     '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
  //   },
  // },

  // Type assertions: MetaBoost management API.
  // A source scan on Dec 12, 2026 found about 95 `as Type` hits here, including tests.
  // `as const` stays allowed. Uncomment this block in its own pull request.
  // {
  //   files: [
  //     'apps/management-api/**/*.{ts,tsx}',
  //   ],
  //   rules: {
  //     '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
  //   },
  // },

  // Type assertions: MetaBoost web.
  // A source scan on Dec 12, 2026 found about 38 `as Type` hits here, including tests.
  // `as const` stays allowed. Uncomment this block in its own pull request.
  // {
  //   files: [
  //     'apps/web/**/*.{ts,tsx}',
  //   ],
  //   rules: {
  //     '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
  //   },
  // },

  // Type assertions: MetaBoost management web.
  // A source scan on Dec 12, 2026 found about 53 `as Type` hits here, including tests.
  // `as const` stays allowed. Uncomment this block in its own pull request.
  // {
  //   files: [
  //     'apps/management-web/**/*.{ts,tsx}',
  //   ],
  //   rules: {
  //     '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
  //   },
  // },

  // Type assertions: MetaBoost packages.
  // A source scan on Dec 12, 2026 found about 62 `as Type` hits here, including tests.
  // `as const` stays allowed. Uncomment this block in its own pull request.
  // {
  //   files: [
  //     'packages/**/*.{ts,tsx}',
  //   ],
  //   rules: {
  //     '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
  //   },
  // },


  // Named exports. eslint-rules/no-default-export.mjs is not registered.
  // Uncomment in its own pull request. Add this import beside the other local rules:
  // import noDefaultExport from './eslint-rules/no-default-export.mjs';
  // Do not put this on no-restricted-syntax. That key is already used for other checks,
  // and a later block would replace those selectors.
  // {
  //   files: ['**/*.{ts,tsx,mjs,cjs}'],
  //   ignores: [
  //     '**/{page,layout,template,default,error,loading,not-found,global-error,forbidden,unauthorized,robots,sitemap,manifest}.{ts,tsx}',
  //     '**/{icon,opengraph-image,twitter-image}.{ts,tsx,js}',
  //     '**/*.stories.{ts,tsx}',
  //     '**/.storybook/**',
  //     '**/*.config.{ts,tsx,js,mjs,cjs}',
  //     '**/middleware.ts',
  //     '**/i18n/request.ts',
  //     '**/global-setup.mjs',
  //     'eslint-rules/**',
  //   ],
  //   plugins: {
  //     localExports: {
  //       rules: {
  //         'no-default-export': noDefaultExport,
  //       },
  //     },
  //   },
  //   rules: {
  //     'localExports/no-default-export': 'error',
  //   },
  // },

  // Raw fetch(). Uncomment in its own pull request.
  // Ignored: the shared request helper. Other wrappers are classified in the follow-up.
  // {
  //   files: ['**/*.{ts,tsx,mjs,cjs}'],
  //   ignores: [
  //     'packages/helpers-requests/src/request.ts',
  //   ],
  //   rules: {
  //     'no-restricted-globals': [
  //       'error',
  //       {
  //         name: 'fetch',
  //         message:
  //           'Use the shared request helper. The ignored files are the helper itself or an allowed caller.',
  //       },
  //     ],
  //   },
  // },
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
