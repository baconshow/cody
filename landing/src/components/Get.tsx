// Os três botões de sistema: Windows é o principal (instalador, cheio, magnético); macOS e Linux são contorno.
import type { Content } from '../content/types';
import { LINKS } from '../content/en';
import { Code, Download } from './Icons';
import { Magnetic } from './fx';

export default function Get({ c, align = 'center' }: { c: Content; align?: 'center' | 'start' }) {
  const g = c.hero.get;
  return (
    <div className={`grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3 ${align === 'center' ? 'sm:justify-center' : 'sm:justify-start'}`}>
      <Magnetic className="col-span-2 sm:col-span-1 sm:mr-2">
        <a className="btn btn-primary w-full !min-h-[60px] !px-7 sm:w-auto" href={LINKS.DOWNLOAD}>
          <Download width={22} height={22} />
          <span className="stack"><span className="text-[18px] leading-6">{g.windows}</span><small>{g.installer}</small></span>
        </a>
      </Magnetic>
      {[g.mac, g.linux].map((name) => (
        <a key={name} className="btn btn-ghost !min-h-[60px] !px-5 sm:min-w-[164px]" href={LINKS.SOURCE}>
          <Code width={20} height={20} className="text-ink-2" />
          <span className="stack"><span className="text-[17px] leading-6">{name}</span><small>{g.source}</small></span>
        </a>
      ))}
    </div>
  );
}
