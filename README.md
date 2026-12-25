# lucafior01.github.io

The front page of my maps: https://lucafior01.github.io/

Two of the maps have repositories of their own: [popmap](https://github.com/LucaFior01/popmap) and [tariffmap](https://github.com/LucaFior01/tariffmap). The others will live here, one folder each under `maps/`.

## Run it

You need Node 22 or newer.

```
npm ci
npm run dev      # the site, on your computer
npm test         # the tests
npm run build    # the finished site, in dist/
```

## Add a map

`home/catalogue.ts` lists the maps in the order they appear. A map shows up on the front page once its folder holds two square pictures of at least 720 pixels: `preview.jpg` for light mode and `preview-dark.jpg` for dark mode.

Every push to `main` publishes the site.
