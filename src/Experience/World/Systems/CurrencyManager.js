import Experience from '../../Experience.js'
import { STARTING_COINS, TOWERS_PRICE } from '../../../../static/Configs/GameConfig.js'

let instance = null

export default class CurrencyManager {
    constructor() {
        if (instance) {
            return instance
        }
        instance = this
        this.experience = new Experience()
        this.eventEmitter = this.experience.eventEmitter
        this.coins = STARTING_COINS
        this.registerEvents()
        this.notifyChange()
    }

    registerEvents() {
        this.eventEmitter.on('addCoins', (amount) => {
            console.log(`[CurrencyManager] Adding ${amount} coins`)
            this.addCoins(amount)
        })
    }

    unregisterEvents() {
        this.eventEmitter.off('addCoins')
    }

    getCoins() {
        return this.coins
    }

    canAfford(towerType) {
        const price = TOWERS_PRICE[towerType] ?? 0
        return this.coins >= price
    }

    spendForTower(towerType) {
        const price = TOWERS_PRICE[towerType]
        if (typeof price !== 'number') {
            return false
        }
        if (this.coins < price) {
            return false
        }
        this.coins -= price
        this.notifyChange()
        return true
    }

    addCoins(amount) {
        const val = Number(amount) || 0
        this.coins += val
        this.notifyChange()
    }

    notifyChange() {
        this.eventEmitter.trigger('currencyChanged', [this.coins])
    }

    reset() {
        this.coins = STARTING_COINS
        this.notifyChange()
        // this.unregisterEvents()
    }
}
