import { createPinia as piniaCreate } from 'pinia'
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
export type * from 'pinia'
export { createStore }

/** 创建pinia实例 */
export const createPinia = () => {
    const pinia = piniaCreate()
    pinia.use(piniaPluginPersistedstate)
    pinia.use(asyncPinia)
    return pinia
}
