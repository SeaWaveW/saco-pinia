# @saco/pinia

Pinia 二次封装：`createPinia` 已挂上持久化和跨页签同步；用 `createStore` 建仓库即可。


## 安装

```bash
pnpm add @saco/pinia
```

`pinia` 与 `pinia-plugin-persistedstate` 已随包装上，无需再单独安装。业务项目需自带 Vue 3。


## 接入

```ts
import { createApp } from 'vue'
import { createPinia } from '@saco/pinia'
import App from './App.vue'

const app = createApp(App)
app.use(createPinia())
app.mount('#app')
```

`createPinia()` 已 `use` 持久化插件和跨页签 BroadcastChannel，不必再 `pinia.use`。


## Vite 自动导入

用 [unplugin-auto-import](https://github.com/unplugin/unplugin-auto-import)。把 `'@saco/pinia'` 写进 `packagePresets`，插件会扫描包导出（`createPinia`、`createStore`、`defineStore`、`storeToRefs` 等），不必手写 API 名单。不要把 `'pinia'` 写进 `imports`，那会走到原版 `createPinia`。

```ts
import { defineConfig } from 'vite'
import UnpluginAutoImportVite from 'unplugin-auto-import/vite'

export default defineConfig({
  plugins: [
    UnpluginAutoImportVite({
      imports: ['vue', 'vue-router', 'vue-i18n'],
      packagePresets: ['@saco/pinia'],
      dts: 'auto-imports.d.ts',
    }),
  ],
})
```


## 创建 Store

用 `createStore`，不要再手写 `defineStore` + `persist`。


| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | — | store 标识；同时作为持久化 key。必须全局唯一 |
| `options` | `{ state, getters, actions }` | — | 与 Pinia Options Store 相同 |
| `paths` | `Array<keyof S>` | — | 要持久化的 state 字段；不传（或空数组）则不写入存储 |
| `local` | `boolean` | `true` | `true`：`localStorage` + 跨页签同步；`false`：`sessionStorage`，仅当前页签 |


```ts
import { createStore } from '@saco/pinia'

export const useUserStore = createStore('user', {
  state: () => ({
    name: '',
    token: '',
  }),
  getters: {
    loggedIn() {
      return !!this.token
    },
  },
  actions: {
    setToken(token: string) {
      this.token = token
    },
  },
}, ['name', 'token'])
```

不传 `paths` 则刷新、关页后 state 不会留下：

```ts
export const useUiStore = createStore('ui', {
  state: () => ({ sidebarOpen: true }),
})
```

只想当前页签有效、关掉就丢，第四参传 `false`：

```ts
export const useTempStore = createStore('temp', {
  state: () => ({ draft: '' }),
}, ['draft'], false)
```


## 跨页签同步

仅 `local === true`（默认）会建 `BroadcastChannel`；`local === false` 不建频道。

- 频道名：`saco-pinia:${id}`
- 本页签发出，其它页签接收，不投递给自己
- 接收端 100ms 防抖；套用远端 `$patch` 时不会再广播回去
- SSR / 无 `window` / 无 `BroadcastChannel` 时自动跳过

其它页签把 state 同步过来之后若要跑业务，在 actions 里提供 `asyncStore`：

```ts
export const useUserStore = createStore('user', {
  state: () => ({
    name: '',
    token: '',
  }),
  actions: {
    asyncStore() {
      // 其它页签同步完成后
    },
  },
}, ['name', 'token'])
```


## 其它导出

`defineStore`、`storeToRefs`、`mapState` 等 Pinia API 以及类型均从 `@saco/pinia` 再导出，可替代直接依赖 `pinia`。业务里请用本包的 `createPinia` / `createStore`，不要再用原版 `createPinia`。


## License

MIT
