import * as THREE from 'three'
import ButtonUISprite from './ButtonUISprite'
import Experience from '../Experience'

export default class TowerSelectionSpritesUI {
    constructor(towerWorldPosition) {
        this.experience = new Experience()
        this.scene = this.experience.scene

        this.group = new THREE.Group()
        this.group.position.copy(towerWorldPosition)
        this.group.position.y += 1.2 

        this.radius = 0.8
        this.createButtons()

        this.scene.add(this.group)
    }

    createButtons() {
        const buttons = [
            { key: 'wizardTowerSprite', type: 'wizard' },
            { key: 'archerTowerSprite', type: 'archer' },
            { key: 'freezeTowerSprite', type: 'freeze' },
            { key: 'cannonTowerSprite', type: 'cannon' },
        ]

        const angleStep = (Math.PI * 2) / buttons.length

        buttons.forEach((btn, i) => {
            const angle = i * angleStep

            const x = Math.cos(angle) * this.radius
            const z = Math.sin(angle) * this.radius

            const button = new ButtonUISprite(
                btn.key,
                { x, y: 0, z },
                { x: 0.5, y: 1, z: 0.5 },
                btn.type
            )

            this.group.add(button.sprite)
        })
    }

    destroy() {
        this.group.removeFromParent()
    }
}
