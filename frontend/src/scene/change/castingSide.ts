import { BackSide, DoubleSide, FrontSide, type Material, type Side } from 'three'

/** The side that three draws for a shadow, which is the one away from the light unless a material says otherwise. */
export const castingSide = ({ side, shadowSide }: Material): Side => shadowSide ?? (side === DoubleSide ? DoubleSide : side === FrontSide ? BackSide : FrontSide)
