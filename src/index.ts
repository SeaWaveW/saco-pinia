import { createPinia as piniaCreate } from 'pinia'
import type { Pinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { asyncPinia, createStore } from './utils'

export {
    defineStore,
    storeToRefs,
    acceptHMRUpdate,
    getActivePinia,
    setActivePinia,
    mapActions,
    mapGetters,
    mapState,
    mapStores,
    mapWritableState,
    setMapStoreSuffix,
} from 'pinia'
export type {
    Pinia,
    Store,
    StoreDefinition,
    StoreGeneric,
    StateTree,
    PiniaPlugin,
    PiniaPluginContext,
    DefineStoreOptions,
    _GettersTree,
    _ActionsTree,
} from 'pinia'
export { createStore }

/** 可 app.use，同时保留 Pinia 实例 API（.use / .state） */
type PiniaInstance = Pinia & { install: (app: unknown) => void }

/** 创建pinia实例 */
export const createPinia = (): PiniaInstance => {
    const pinia = piniaCreate()
    pinia.use(piniaPluginPersistedstate)
    pinia.use(asyncPinia)
    return pinia as PiniaInstance
}
