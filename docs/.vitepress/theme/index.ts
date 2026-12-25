import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import KdevCard from './KdevCard.vue'
import PageComments from './PageComments.vue'
import Forum from './Forum.vue'
import StarKdev from './StarKdev.vue'
import VisitorCount from './VisitorCount.vue'
import ProjectList from './ProjectList.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'doc-after': () => [h(KdevCard), h(PageComments)],
      'layout-bottom': () => h(VisitorCount),
      'nav-bar-content-after': () => h('div', { class: 'nav-star' }, [h(StarKdev, { compact: true })]),
    }),
  enhanceApp({ app }) {
    app.component('Forum', Forum)
    app.component('StarKdev', StarKdev)
    app.component('ProjectList', ProjectList)
  },
}
