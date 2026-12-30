type HeroSize = "portrait" | "hd";
const root = "/innofusion/experience/hero/arrival/";

export function entranceSource(size: HeroSize) {
  return `${root + size}/rise.mp4`;
}

export function heroSize(phone: boolean): HeroSize {
  return phone ? "portrait" : "hd";
}

export function heroFrame(id: string, size: HeroSize = "hd") {
  return `${root + size}/${id}.jpg`;
}

export function heroLayer(name: string, size: HeroSize = "hd") {
  return `${root + size}/${name}.webp`;
}
