/* eslint-disable @next/next/no-img-element -- static SVG illustrations. */

/**
 * An illustration with a dark-mode version (`name-dark.svg` next to
 * `name.svg`). Both are in the page and CSS shows the one for the current
 * theme (theme.css: .themed-light / .themed-dark), so switching is instant.
 */
export function ThemedImg({
  src,
  alt = "",
  className = "",
  ...rest
}: { src: string; alt?: string; className?: string } & Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "alt" | "className">) {
  const dark = src.replace(/\.svg$/, "-dark.svg");
  return (
    <>
      <img src={src} alt={alt} className={`${className} themed-light`} {...rest} />
      <img src={dark} alt="" aria-hidden="true" className={`${className} themed-dark`} {...rest} />
    </>
  );
}
