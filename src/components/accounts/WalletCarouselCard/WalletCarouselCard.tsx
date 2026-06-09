"use client"

import type { SerializedWallet } from "@/src/types/wallets"
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "../../ui/carousel"
import { WalletCard } from "@/src/components/accounts/WalletSharedComponents/WalletCard"

interface WalletCarouselCardProps {
  wallets: SerializedWallet[]
  selectedId: string
  onSelect: (wallet: SerializedWallet) => void
}

export function WalletCarouselCard({ wallets, selectedId, onSelect }: WalletCarouselCardProps) {
  return (
    <div className="relative flex items-center">
      <Carousel opts={{ align: "start" }} className="w-full pr-10">
        <CarouselContent>
          {wallets.map((wallet) => (
            <CarouselItem key={wallet.id} className="basis-1/2 lg:basis-1/4 2xl:basis-1/5">
              <WalletCard
                wallet={wallet}
                selected={selectedId === wallet.id}
                onClick={onSelect}
              />
            </CarouselItem>
          ))}
        </CarouselContent>
        <div className="absolute -right-0 flex flex-col gap-1 top-1/2 -translate-y-1/2 gap-3">
          <CarouselPrevious className="static translate-y-0 translate-x-0 top-auto left-auto right-auto bottom-auto relative" />
          <CarouselNext className="static translate-y-0 translate-x-0 top-auto left-auto right-auto bottom-auto relative" />
        </div>
      </Carousel>
    </div>
  )
}