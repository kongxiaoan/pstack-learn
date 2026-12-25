import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import KdevCard from './KdevCard.vue'
import PageComments from './PageComments.vue'
import Forum from './Forum.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'doc-after': () => [h(KdevCard), h(PageComments)],
    }),
  enhanceApp({ app }) {
    app.component('Forum', Forum)
  },
}
