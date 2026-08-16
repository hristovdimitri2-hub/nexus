'use client'

import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Settings, Info, Github, Heart } from 'lucide-react'

export function NexusSettings() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="h-6 w-6 text-white/50" /> Настройки
        </h2>
        <p className="text-sm text-white/40 mt-0.5">Конфигурация на NEXUS Discovery Engine</p>
      </div>

      <Card className="bg-[#12141c] border-white/5">
        <CardContent className="p-6 space-y-6">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-white">За NEXUS Discovery Engine</h3>
              <p className="text-xs text-white/40 leading-relaxed mt-1">
                NEXUS е AI Research Operating System, която непрекъснато следи научни публикации, патенти и технически доклади. Системата анализира информацията чрез специализирани AI агенти и предлага нови научни, инженерни и бизнес възможности — проактивно, без да чака въпроси от потребителя.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-white/[0.02] border border-white/5">
              <p className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Версия</p>
              <p className="text-sm font-medium text-white">0.2.0 — MVP</p>
            </div>
            <div className="p-4 rounded-lg bg-white/[0.02] border border-white/5">
              <p className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Интервал на сканиране</p>
              <p className="text-sm font-medium text-white">На всеки 6 часа</p>
            </div>
            <div className="p-4 rounded-lg bg-white/[0.02] border border-white/5">
              <p className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Максимум открития</p>
              <p className="text-sm font-medium text-white">10 на сканиране</p>
            </div>
            <div className="p-4 rounded-lg bg-white/[0.02] border border-white/5">
              <p className="text-[10px] text-white/30 uppercase tracking-wider mb-1">Език на интерфейса</p>
              <p className="text-sm font-medium text-white">Български</p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-white/[0.02] border border-white/5">
            <p className="text-[10px] text-white/30 uppercase tracking-wider mb-2">7 Основни модуля</p>
            <div className="flex flex-wrap gap-2">
              {['Събиране на данни', 'Обработка на знания', 'AI Агенти', 'Innovation Engine', 'Business Engine', 'Strategic Engine', 'Evolution Engine'].map(m => (
                <Badge key={m} variant="outline" className="text-[10px] px-2 py-0.5 border-white/10 text-white/40">{m}</Badge>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-lg bg-white/[0.02] border border-white/5">
            <p className="text-[10px] text-white/30 uppercase tracking-wider mb-2">Принципи на архитектурата</p>
            <ul className="space-y-1.5 text-xs text-white/50">
              <li className="flex items-start gap-2"><span className="text-emerald-400 mt-0.5">+</span> Модулна архитектура — всеки модул може да работи независимо</li>
              <li className="flex items-start gap-2"><span className="text-emerald-400 mt-0.5">+</span> Мултимоделна AI поддръжка — без зависимост от един доставчик</li>
              <li className="flex items-start gap-2"><span className="text-emerald-400 mt-0.5">+</span> Памет — съхранява собствения си опит и предишни анализи</li>
              <li className="flex items-start gap-2"><span className="text-emerald-400 mt-0.5">+</span> Проактивност — открива възможности, без да чака запитвания</li>
              <li className="flex items-start gap-2"><span className="text-emerald-400 mt-0.5">+</span> Кръстосано-домейнов анализ — комбинира знания от различни области</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}