export const MediaLink = ({
  title,
  image,
  link,
  subtitle,
  badge,
}: {
  title: string;
  image?: string;
  link: string;
  subtitle?: string;
  badge?: string;
}) => {
  return (
    <a
      href={link}
      className="my-2 flex w-full gap-x-5 rounded-lg border border-ctp-peach p-2 text-ctp-peach md:my-5 md:w-60 md:flex-col md:items-center md:border-0 md:text-ctp-mauve"
    >
      <div className="relative w-14 shrink-0 md:w-auto">
        {image ? (
          <img
            src={image}
            alt={title}
            width={175}
            height={250}
            loading="lazy"
            className="w-14 rounded-md md:w-[175px]"
          />
        ) : (
          <div className="aspect-[175/250] w-14 rounded-md bg-ctp-surface0 md:w-[175px]" />
        )}
        {badge && (
          <span className="absolute bottom-1 left-1 hidden rounded bg-ctp-mantle px-1.5 text-[10px] text-ctp-teal md:block">
            {badge}
          </span>
        )}
      </div>
      <div className="flex flex-col text-start md:mt-3 md:w-[175px]">
        <span className="md:text-md text-sm">{title}</span>
        {subtitle && (
          <span className="text-xs text-ctp-subtext0">
            {badge && <span className="md:hidden">{badge} · </span>}
            {subtitle}
          </span>
        )}
      </div>
    </a>
  );
};
