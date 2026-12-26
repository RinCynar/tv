import { motion } from 'framer-motion'
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  ExternalLink,
  Film,
  Flame,
  Heart,
  Play,
  Star,
  Tv,
} from 'lucide-react'
import { getBackdropUrl, getPosterUrl } from '@/shared/lib/tmdb'
import type { TmdbMediaItem, TmdbMediaType } from '@/shared/types/tmdb'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import type { DetailImage, TmdbRichDetail } from './types'

interface DetailHeroSectionProps {
  detail: Pick<
    TmdbMediaItem,
    'title' | 'overview' | 'posterPath' | 'backdropPath' | 'releaseDate' | 'voteAverage' | 'popularity'
  >
  richDetail: TmdbRichDetail
  tmdbType: TmdbMediaType
  releaseYear: string
  runtimeLabel: string
  adultLevel: string
  heroLogo: DetailImage | null
  favorited: boolean
  onBack: () => void
  onPlayNow: () => void
  onContinueWatching?: () => void
  continueWatchingLabel?: string
  continueWatchingProgressLabel?: string
  onToggleFavorite: () => void
}

export function DetailHeroSection({
  detail,
  richDetail,
  tmdbType,
  releaseYear,
  runtimeLabel,
  adultLevel,
  heroLogo,
  favorited,
  onBack,
  onPlayNow,
  onContinueWatching,
  continueWatchingLabel,
  continueWatchingProgressLabel,
  onToggleFavorite,
}: DetailHeroSectionProps) {
  const heroBadgeClass =
    'h-6 gap-1 px-2 text-[10px] leading-none text-foreground [&_svg]:size-3 md:h-7 md:gap-1.5 md:px-2.5 md:text-xs md:[&_svg]:size-3.5'
  const playNowLabel = onContinueWatching ? '从头播放' : '立即播放'

  return (
    <section className="relative overflow-hidden rounded-lg">
      {detail.backdropPath ? (
        <img
          src={getBackdropUrl(detail.backdropPath, 'w1280')}
          alt={detail.title}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-surface-container-high to-surface-container-highest" />
      )}

      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/65 via-50% to-background/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-background/85 via-transparent to-transparent" />

      <Button
        variant="ghost"
        onClick={onBack}
        className="absolute top-4 left-4 z-20 h-8 rounded-full px-2.5 !bg-transparent text-foreground/90 transition-colors hover:!bg-transparent hover:text-primary sm:h-9 sm:px-3"
      >
        <ArrowLeft className="size-4" />
        返回
      </Button>
      {richDetail.homepage && (
        <Button
          asChild
          variant="ghost"
          className="absolute top-4 right-24 z-20 h-8 rounded-full px-2.5 !bg-transparent text-foreground/90 transition-colors hover:!bg-transparent hover:text-foreground sm:right-16 sm:h-9 sm:px-3 md:right-4"
        >
          <a href={richDetail.homepage} target="_blank" rel="noreferrer">
            <ExternalLink className="size-4" />
            <span className="md:hidden">官网</span>
            <span className="hidden md:inline">官方页面</span>
            <span className="sr-only md:hidden">官方页面</span>
          </a>
        </Button>
      )}
      <Button
        variant="ghost"
        className="absolute top-4 right-4 z-20 h-8 gap-1 rounded-full px-1.5 !bg-transparent text-foreground/90 hover:!bg-transparent hover:text-foreground focus-visible:!bg-transparent active:!bg-transparent sm:h-9 sm:px-2 md:hidden"
        onClick={onToggleFavorite}
        aria-label={favorited ? '取消收藏' : '加入收藏'}
      >
        <motion.span
          key={favorited ? 'mobile-favorited' : 'mobile-unfavorited'}
          initial={{ scale: 0.65, rotate: -14, opacity: 0.6 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 520, damping: 24 }}
        >
          <Heart className={`size-4 transition-colors ${favorited ? 'fill-mod-about text-mod-about' : ''}`} />
        </motion.span>
        <span className="text-xs font-medium">{favorited ? '已收藏' : '收藏'}</span>
      </Button>

      <div className="relative z-10 flex min-h-[420px] flex-col justify-end gap-5 p-4 sm:min-h-[460px] sm:p-5 md:min-h-[620px] md:gap-6 md:p-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-4 md:max-w-2xl">
          <div className="space-y-3">
            {heroLogo ? (
              <img
                src={getPosterUrl(heroLogo.file_path, 'w500')}
                alt={detail.title}
                className="max-h-24 max-w-[78vw] object-contain sm:max-w-[320px] md:max-h-36 md:max-w-[420px]"
              />
            ) : (
              <h1 className="text-3xl leading-tight font-bold text-foreground md:text-5xl">{detail.title}</h1>
            )}
            {richDetail.tagline && <p className="text-sm italic text-foreground/80 md:text-base">{richDetail.tagline}</p>}
          </div>

          <div className="flex items-center gap-1.5 overflow-hidden text-xs md:hidden">
            <Badge variant="outline" className={`${heroBadgeClass} shrink-0 bg-background/20`}>
              {tmdbType === 'movie' ? (
                <>
                  <Film />
                  电影
                </>
              ) : (
                <>
                  <Tv />
                  剧集
                </>
              )}
            </Badge>
            {releaseYear && (
              <Badge variant="outline" className={`${heroBadgeClass} shrink-0 bg-background/20`}>
                <CalendarDays />
                {releaseYear}
              </Badge>
            )}
            {detail.voteAverage > 0 ? (
              <Badge variant="outline" className={`${heroBadgeClass} shrink-0 bg-background/20`}>
                <Star className="fill-current text-mod-profile" />
                {detail.voteAverage.toFixed(1)}
              </Badge>
            ) : (
              <Badge variant="outline" className={`${heroBadgeClass} shrink-0 bg-background/20`}>
                <Flame className="text-mod-profile" />
                {detail.popularity.toFixed(1)}
              </Badge>
            )}
            {adultLevel && (
              <Badge
                variant="outline"
                className={`${heroBadgeClass} shrink-0 ${adultLevel === 'NSFW' ? 'bg-destructive/80 text-destructive-foreground' : 'bg-mod-system/80 text-primary-foreground'}`}
              >
                {adultLevel}
              </Badge>
            )}
          </div>

          <div className="hidden flex-wrap items-center gap-2 text-sm md:flex">
            <Badge variant="outline" className={`${heroBadgeClass} bg-background/20 hover:bg-background/30`}>
              {tmdbType === 'movie' ? (
                <>
                  <Film />
                  电影
                </>
              ) : (
                <>
                  <Tv />
                  剧集
                </>
              )}
            </Badge>
            {releaseYear && (
              <Badge variant="outline" className={`${heroBadgeClass} bg-background/20 hover:bg-background/30`}>
                <CalendarDays />
                {releaseYear}
              </Badge>
            )}
            {detail.voteAverage > 0 && (
              <Badge variant="outline" className={`${heroBadgeClass} bg-background/20 hover:bg-background/30`}>
                <Star className="fill-current text-mod-profile" />
                {detail.voteAverage.toFixed(1)}
              </Badge>
            )}
            <Badge variant="outline" className={`${heroBadgeClass} bg-background/20 hover:bg-background/30`}>
              <Flame className="text-mod-profile" />
              热度 {detail.popularity.toFixed(1)}
            </Badge>
            {adultLevel && (
              <Badge
                variant="outline"
                className={`${heroBadgeClass} ${adultLevel === 'NSFW' ? 'bg-destructive/80 hover:bg-destructive text-destructive-foreground' : 'bg-mod-system/80 hover:bg-mod-system text-primary-foreground'}`}
              >
                {adultLevel}
              </Badge>
            )}
            {runtimeLabel && (
              <Badge variant="outline" className={`${heroBadgeClass} bg-background/20 hover:bg-background/30`}>
                <Clock3 />
                {runtimeLabel}
              </Badge>
            )}
            {tmdbType === 'tv' && (
              <Badge variant="outline" className={`${heroBadgeClass} bg-background/20 hover:bg-background/30`}>
                {richDetail.number_of_seasons || 0} 季 / {richDetail.number_of_episodes || 0} 集
              </Badge>
            )}
          </div>

          <p className="line-clamp-2 text-sm leading-6 text-foreground/85 md:line-clamp-4 md:text-base">{detail.overview || '暂无简介'}</p>

          <div className="flex flex-wrap gap-3">
            {onContinueWatching ? (
              <Button
                className="group relative rounded-full bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
                onClick={onContinueWatching}
              >
                <span className={`inline-flex items-center gap-1.5 transition-opacity duration-200 ${continueWatchingProgressLabel ? 'sm:group-hover:opacity-0' : ''}`}>
                  <Play className="size-4 fill-current" />
                  继续观看
                  {continueWatchingLabel ? (
                    <span className="hidden sm:inline">· {continueWatchingLabel}</span>
                  ) : null}
                </span>
                {continueWatchingProgressLabel ? (
                  <span className="pointer-events-none absolute inset-0 hidden items-center justify-center text-xs font-semibold opacity-0 transition-opacity duration-200 group-hover:opacity-100 sm:flex">
                    {continueWatchingProgressLabel}
                  </span>
                ) : null}
              </Button>
            ) : null}
            <Button
              className="rounded-full bg-secondary font-semibold text-secondary-foreground hover:bg-secondary/90"
              data-tv-play=""
              onClick={onPlayNow}
            >
              <Play className="size-4" />
              {playNowLabel}
            </Button>
            <Button
              variant="outline"
              className="hidden rounded-full border border-border/30 bg-surface-container/60 font-semibold text-foreground hover:bg-surface-container/80 md:inline-flex"
              onClick={onToggleFavorite}
            >
              <motion.span
                key={favorited ? 'favorited' : 'unfavorited'}
                initial={{ scale: 0.65, rotate: -14, opacity: 0.6 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 24 }}
              >
                <Heart className={`size-4 transition-colors ${favorited ? 'fill-mod-about text-mod-about' : ''}`} />
              </motion.span>
              {favorited ? '已加入收藏' : '加入收藏'}
            </Button>
          </div>
        </div>

        <div className="hidden w-36 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-container-lowest lg:block">
          {detail.posterPath ? (
            <img
              src={getPosterUrl(detail.posterPath, 'w342')}
              alt={detail.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="bg-muted text-muted-foreground flex aspect-[2/3] items-center justify-center text-xs">无海报</div>
          )}
        </div>
      </div>
    </section>
  )
}
