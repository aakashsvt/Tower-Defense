import * as THREE from 'three'
import Experience from '../Experience'

export default class ButtonUISprite {
    constructor(resourceName, position, scale, type) {
        this.experience = new Experience()
        this.resources = this.experience.resources

        this.texture = this.resources.items[resourceName]
        this.texture.colorSpace = THREE.SRGBColorSpace

        this.position = position
        this.scale = scale
        this.type = type

        this.createSprite()
    }

    createSprite() {
        this.material = new THREE.SpriteMaterial({
            map: this.texture,
            transparent: true,
            depthTest: false,   
            depthWrite: false,
        })

        this.sprite = new THREE.Sprite(this.material)

        this.sprite.position.set(
            this.position.x,
            this.position.y,
            this.position.z
        )

        this.sprite.scale.set(
            this.scale.x,
            this.scale.y,
            this.scale.z
        )

        this.sprite.userData.type = this.type
        this.sprite.userData.isUIButton = true
    }
}
