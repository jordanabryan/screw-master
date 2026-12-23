<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import { drawBoard } from '@/game/art/boardArt'
import { drawPanel, drawPanelShadow } from '@/game/art/panelArt'
import { drawScrew } from '@/game/art/screwArt'
import type { Look } from '@/game/config/worlds'
import { SCREW_RADIUS } from '@/game/logic/geometry'
import type { PanelData } from '@/game/logic/types'

/** Draws panels exactly as the game does, scaled to show `span` board units across. */
const { panels, look, span = 110, board = false } = defineProps<{ panels: PanelData[]; look: Look; span?: number; board?: boolean }>()
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')

function draw(): void {
  const el = canvas.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx || !el.clientWidth) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  el.width = el.clientWidth * dpr
  el.height = el.clientHeight * dpr
  const u = el.width / span
  if (board) drawBoard(ctx, el.width, el.height, u, look)
  ctx.translate(el.width / 2, el.height / 2)
  panels.forEach((p, i) => {
    ctx.save()
    ctx.translate(p.x * u, p.y * u)
    ctx.save()
    ctx.translate(0.7 * u, 1.3 * u)
    drawPanelShadow(ctx, p, u)
    ctx.restore()
    drawPanel(ctx, p, u, look, i + 1)
    for (const s of p.screws) {
      ctx.save()
      ctx.translate(s.x * u, s.y * u)
      drawScrew(ctx, s.colour, SCREW_RADIUS * u, s.kind)
      ctx.restore()
    }
    ctx.restore()
  })
}

const observer = new ResizeObserver(draw)
onMounted(() => canvas.value && observer.observe(canvas.value))
onUnmounted(() => observer.disconnect())
watch(() => [panels, look], draw)
</script>

<template><canvas ref="canvas" class="block" aria-hidden="true" /></template>
