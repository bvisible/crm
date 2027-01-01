import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import path from 'path'
import { VitePWA } from 'vite-plugin-pwa'
import frappeui from 'frappe-ui/vite'
import { whatsappUISource } from './whatsapp-ui.js'
import {
  absentCodePackAliases,
  frameworkUIExportAliases,
} from './framework-ui.js'
//// Neoffice — see the file
import sharedWords from './sharedWords.js'

// https://vitejs.dev/config/
export default defineConfig(() => {
  const config = {
    plugins: [
      //// Neoffice — the words of Frappe's shared pieces (lists, fields, uploads) in the reader's language: see the file
      sharedWords(),
      vue(),
      vueJsx(),
      VitePWA({
        registerType: 'autoUpdate',
        workbox: {
          maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        },
        devOptions: {
          enabled: true,
        },
        //// Neoffice — upstream's manifest (its brand's name and icons) is not built: the page names the one
        //// neoffice_theme serves, with our icons and the name in the reader's language (neoffice_theme/home_screen.py).
        manifest: false,
      }),
    ],
    resolve: {
      alias: [
        { find: '@', replacement: path.resolve(import.meta.dirname, 'src') },
        // ahead of '@framework/ui': the exact subpaths its package.json exports
        ...frameworkUIExportAliases(),
        ...absentCodePackAliases(),
        // ahead of '@framework/ui': the island lives outside ui/src
        {
          find: '@framework/ui/island',
          replacement: path.resolve(
            import.meta.dirname,
            '../../frappe/ui/island',
          ),
        },
        // point at the package src dir (not index.ts) so subpath imports like
        // `@whatsapp/ui/components/Messages` resolve to a real file
        { find: '@whatsapp/ui', replacement: whatsappUISource() },
        // same shape for @framework/ui: its account form pieces (Grid, Link) are
        // what @whatsapp/ui's AccountForm is built on
        {
          find: '@framework/ui',
          replacement: path.resolve(import.meta.dirname, '../../frappe/ui/src'),
        },
      ],
      // ensure the linked @whatsapp/ui package reuses the host app's single copy of each peer:
      // the symlinked source has no node_modules of its own, so dedupe resolves its imports
      // (`dompurify`, and the peers below) to the host's copy.
      // `reka-ui` is what frappe-ui builds on and it passes state through provide/inject,
      // so a second copy silently breaks context across a linked package's components.
      // the editor packages must resolve to one copy each: tiptap imports
      // `@tiptap/pm/model` while prosemirror-state/transform/tables import bare
      // `prosemirror-model`, so a nested install of either throws "multiple
      // versions of prosemirror-model were loaded" on mention insert. Unlike
      // optimizeDeps (dev-only) this also applies to the production build.
      // @framework/ui is aliased to frappe's ui/src, so its own direct deps
      // (leaflet, cropperjs, vuedraggable, marked, jsbarcode, @codemirror/view) must also
      // come from here: a bench
      // build never installs apps/frappe/ui/node_modules.
      dedupe: [
        'vue',
        'vue-router',
        'frappe-ui',
        'reka-ui',
        // frappe's own node_modules has an old @vueuse/core without the exports frappe-ui needs
        '@vueuse/core',
        'dompurify',
        'cropperjs',
        'leaflet',
        'leaflet-draw',
        'leaflet.locatecontrol',
        // the Barcode field's bars, loaded on its first use
        'jsbarcode',
        // ConditionBuilder's drag handles; resolved from the host for the same reason
        'vuedraggable',
        '@tiptap/core',
        '@tiptap/pm',
        '@tiptap/vue-3',
        'prosemirror-model',
        'prosemirror-state',
        'prosemirror-view',
        'prosemirror-transform',
        '@codemirror/state',
        '@codemirror/view',
        '@codemirror/autocomplete',
        '@codemirror/commands',
        '@codemirror/language',
        '@codemirror/search',
        // the kit's Code field: JSON lint and the JSON and Markdown grammars
        '@codemirror/lang-json',
        '@codemirror/lang-markdown',
        '@codemirror/lint',
        // the grammars' parser and tags: a nested copy breaks highlighting ("tags is not iterable")
        '@lezer/common',
        '@lezer/highlight',
        '@lezer/lr',
        'marked',
        // the kit's Text Editor read view highlights code blocks with it (lazy)
        'lowlight',
      ],
    },
    optimizeDeps: {
      include: [
        'tailwind.config.js',
        // pre-bundled together so prosemirror-state/view share the model and
        // transform the editor loads, instead of carrying their own copies
        'prosemirror-model',
        'prosemirror-state',
        'prosemirror-transform',
        'prosemirror-view',
        'lowlight',
        'interactjs',
        // frappe-ui's code editor imports these as source; bundled together they
        // share one @codemirror/state, which CodeMirror checks with instanceof
        '@codemirror/state',
        '@codemirror/view',
        '@codemirror/autocomplete',
        '@codemirror/commands',
        '@codemirror/language',
        '@codemirror/search',
      ],
      // frappe-ui ships source: pre-bundling it bundles the editor's scripts but
      // leaves its .vue files outside, so the editor code loads twice
      exclude: ['frappe-ui'],
    },
    server: {
      fs: {
        // allow the bench `apps/` dir so Vite can serve linked local packages
        // (frappe-ui, @whatsapp/ui, @framework/ui) that live in sibling app repos
        allow: [path.resolve(import.meta.dirname, '../..')],
      },
    },
  }

  config.plugins.unshift(
    frappeui({
      frappeProxy: true,
      lucideIcons: true,
      jinjaBootData: true,
      // its esbuild helper breaks Vite 8's dependency scan
      codeLanguages: false,
      buildConfig: {
        indexHtmlPath: '../crm/www/crm.html',
        emptyOutDir: true,
        //// Neoffice — upstream builds with sourcemap: true. This build is committed
        //// and shipped to every instance, so the maps would travel with it for no
        //// field use. Set in 037f346f, kept through the upstream v1.83.0 merge.
        sourcemap: false,
      },
    }),
  )

  return config
})
