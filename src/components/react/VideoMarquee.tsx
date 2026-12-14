'use client';

import { useState } from 'react';

interface VideoItem {
  id: string;
  title: string;
  creator: string;
  href: string;
  cover: string;
}

const VIDEOS: VideoItem[] = [
  {
    id: '7665558642262838548',
    title: 'Marketing para principiantes',
    creator: '@ideasparaganar92',
    href: 'https://www.tiktok.com/@ideasparaganar92/video/7665558642262838548',
    cover: 'https://p16-common-sign.tiktokcdn.com/tos-alisg-p-0037/oAAinSMtAwBEmB8piAi8EahRBIIYILEPAAGnr~tplv-photomode-zoomcover:720:720.jpeg?dr=14555&x-expires=1796756400&x-signature=W8YcB%2FqXHLrw48FBCafooz5KmW4%3D&t=4d5b0474&ps=13740610&shp=81f88b70&shcp=43f4a2f9&idc=my2&ftpl=1',
  },
  {
    id: '7703600983141551412',
    title: 'Anuncios para tu negocio con IA',
    creator: '@ricardocabra.ia',
    href: 'https://www.tiktok.com/@ricardocabra.ia/video/7703600983141551412',
    cover: 'https://p16-common-sign.tiktokcdn.com/tos-alisg-p-4863-sg/oUwqvkoE9cHfLBPdsgBLgIV6IEeqbgDm3PFBFB~tplv-photomode-zoomcover:720:720.jpeg?dr=14555&x-expires=1796756400&x-signature=u5T%2FrmKMinbEbfegCpJez9x%2Fqr0%3D&t=4d5b0474&ps=13740610&shp=81f88b70&shcp=43f4a2f9&idc=my2&ftpl=1',
  },
  {
    id: '7682714075524009247',
    title: 'Ganchos para vender sin insistir',
    creator: '@unchazedfinds',
    href: 'https://www.tiktok.com/@unchazedfinds/video/7682714075524009247',
    cover: 'https://p16-common-sign.tiktokcdn.com/tos-useast8-p-0068-tx2/ogEUEuIAVwAFSEn9E7Rgvnf0AvDcECAQMAeqc8~tplv-photomode-zoomcover:720:720.jpeg?dr=14555&x-expires=1796756400&x-signature=jnac9Fe%2Ber8ZU%2B6s5U%2FlTbtKFbM%3D&t=4d5b0474&ps=13740610&shp=81f88b70&shcp=43f4a2f9&idc=my2&ftpl=1',
  },
  {
    id: '7504867101245476151',
    title: 'Psicología y comunicación en marketing',
    creator: '@conexion.irracional',
    href: 'https://www.tiktok.com/@conexion.irracional/video/7504867101245476151',
    cover: 'https://p16-common-sign.tiktokcdn.com/tos-maliva-p-0068/o80JEEEqtBANpEAtA1iygI0AACjoPBPEIOfbmi~tplv-photomode-zoomcover:720:720.jpeg?dr=14555&x-expires=1796756400&x-signature=VaQPYa8iz85e9YlxgrJcPDAbo1Q%3D&t=4d5b0474&ps=13740610&shp=81f88b70&shcp=43f4a2f9&idc=my2&ftpl=1',
  },
  {
    id: '7521032677928062214',
    title: 'Copywriting: palabras que conectan',
    creator: '@dygitalis',
    href: 'https://www.tiktok.com/@dygitalis/video/7521032677928062214',
    cover: 'https://p16-common-sign.tiktokcdn.com/tos-maliva-p-0068/osoAJYApgC3IBAFRsBrQ4sBAAYEwQffDHNJDEm~tplv-photomode-zoomcover:720:720.jpeg?dr=14555&x-expires=1796756400&x-signature=ZSw8EQM9CZaVz%2BpsW0hFIJIsg1g%3D&t=4d5b0474&ps=13740610&shp=81f88b70&shcp=43f4a2f9&idc=my2&ftpl=1',
  },
  {
    id: '7701380406209187078',
    title: 'Consejos prácticos de marketing',
    creator: '@armando.brandmarketing',
    href: 'https://www.tiktok.com/@armando.brandmarketing/video/7701380406209187078',
    cover: 'https://p16-common-sign.tiktokcdn.com/tos-alisg-p-0037/okhbdGYgoALZDKDeIAxBU4VWmfjuwAecIg1CNn~tplv-photomode-zoomcover:720:720.jpeg?dr=14555&x-expires=1796756400&x-signature=Dh9x1oGAJ6tqv4%2FZDjmO6mOihKc%3D&t=4d5b0474&ps=13740610&shp=81f88b70&shcp=43f4a2f9&idc=my2&ftpl=1',
  },
  {
    id: '7688157563199900949',
    title: 'Contenido que atrae clientes con IA',
    creator: '@lesliebonilla_marketing',
    href: 'https://www.tiktok.com/@lesliebonilla_marketing/video/7688157563199900949',
    cover: 'https://p16-common-sign.tiktokcdn.com/tos-alisg-p-0037/oksAsCEdR1DARegaKhAsF8jBfrUAFqQEpcIPqX~tplv-photomode-zoomcover:720:720.jpeg?dr=14555&x-expires=1796756400&x-signature=12JKSRzJywORzW%2BNhikdwYtXAR4%3D&t=4d5b0474&ps=13740610&shp=81f88b70&shcp=43f4a2f9&idc=my2&ftpl=1',
  },
  {
    id: '7626792635574783240',
    title: 'Ideas de contenido para negocios',
    creator: '@byluisramosmty',
    href: 'https://www.tiktok.com/@byluisramosmty/video/7626792635574783240',
    cover: 'https://p16-common-sign.tiktokcdn.com/tos-alisg-p-0037/owAkAC50ui7AlIYIOaXPAiz6nBlRSfI4MTTsqw~tplv-tiktokx-origin.image?dr=14575&x-expires=1796756400&x-signature=VS7E3XcdoMPwULl5j40hhYXgtrA%3D&t=4d5b0474&ps=13740610&shp=81f88b70&shcp=43f4a2f9&idc=my',
  },
];

const COPIES = 3;

function VideoCard({ video }: { video: VideoItem }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const embed = `https://www.tiktok.com/player/v1/${video.id}?autoplay=1&muted=1&loop=1&controls=1&description=0&music_info=0`;

  return (
    <div
      className="group/card relative mr-5 w-44 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-neutral-950 sm:w-56 dark:border-slate-800"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setIsPlaying(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setIsPlaying(false);
      }}
    >
      <div className="relative aspect-[9/16] overflow-hidden">
        {isPlaying ? (
          <iframe
            className="absolute inset-0 h-full w-full border-0"
            src={embed}
            title={`${video.title} en TikTok`}
            allow="autoplay; encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
          />
        ) : (
          <button
            type="button"
            className="absolute inset-0 h-full w-full overflow-hidden bg-gradient-to-br from-neutral-950 via-slate-900 to-fuchsia-950 text-left text-white focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
            onClick={() => setIsPlaying(true)}
            aria-label={`Reproducir: ${video.title}`}
          >
            {!coverFailed && (
              <img
                src={video.cover}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                onError={() => setCoverFailed(true)}
              />
            )}
            <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/20" aria-hidden="true" />
            <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold tracking-wide backdrop-blur-sm">
              TikTok
            </span>
            <span className="absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-lg text-white ring-1 ring-white/50 backdrop-blur-sm transition group-hover/card:scale-110">
              <span aria-hidden="true">▶</span>
            </span>
            <span className="absolute inset-x-0 bottom-0 p-4">
              <span className="block text-base font-bold leading-snug">{video.title}</span>
              <span className="mt-2 block text-xs text-white/80">{video.creator}</span>
            </span>
          </button>
        )}
        {isPlaying && (
          <a
            href={video.href}
            target="_blank"
            rel="noreferrer"
            className="absolute right-2 top-2 z-10 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-black"
          >
            Abrir en TikTok
          </a>
        )}
      </div>
    </div>
  );
}

export default function VideoMarquee() {
  const loop = Array.from({ length: COPIES }).flatMap(() => VIDEOS);

  return (
    <div className="relative overflow-hidden py-2 mask-[linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <div
        className="animate-video-marquee flex w-max hover:[animation-play-state:paused]"
        style={{ animationDuration: '95s' }}
      >
        {loop.map((video, i) => (
          <VideoCard key={`${video.id}-${i}`} video={video} />
        ))}
      </div>
    </div>
  );
}
