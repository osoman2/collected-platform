"use client"

import { financialData } from "@/lib/financial-data"

export function RentabilityChart() {
  const latestData = financialData.periodos[0]

  return (
    <div className="rounded-2xl p-6 border border-neutral-200 bg-white">
      <h3 className="font-semibold text-black mb-4">Rentabilidad</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-600">ROE</span>
          <span className="text-2xl font-semibold text-black">{latestData.roe}%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-600">Margen Neto</span>
          <span className="text-2xl font-semibold text-black">{latestData.margen_neto}%</span>
        </div>
      </div>
    </div>
  )
}

export function LiquidityChart() {
  const latestData = financialData.periodos[0]

  return (
    <div className="rounded-2xl p-6 border border-neutral-200 bg-white">
      <h3 className="font-semibold text-black mb-4">Liquidez</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-600">Ratio Corriente</span>
          <span className="text-2xl font-semibold text-black">{latestData.ratio_corriente}x</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-600">Liquidez</span>
          <span className="text-2xl font-semibold text-black">{latestData.liquidez}x</span>
        </div>
      </div>
    </div>
  )
}

export function IncomeChart() {
  const latestData = financialData.periodos[0]

  return (
    <div className="rounded-2xl p-6 border border-neutral-200 bg-white">
      <h3 className="font-semibold text-black mb-4">Ingresos</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-600">Ingresos Totales</span>
          <span className="text-2xl font-semibold text-black">S/{(latestData.ingresos / 1000000).toFixed(1)}M</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-600">Flujo de Caja Libre</span>
          <span className="text-2xl font-semibold text-black">
            S/{(latestData.flujo_caja_libre / 1000000).toFixed(2)}M
          </span>
        </div>
      </div>
    </div>
  )
}
