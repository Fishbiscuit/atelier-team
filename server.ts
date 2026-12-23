import { defineFacet } from "@earendil-works/pi-roam/v1";
import { Http } from "@earendil-works/pi-roam/v1/server";
// Only the two catalog endpoints and their image paths are used by Find a painting.
const images = [
  "https://www.artic.edu/iiif/2/",
  "https://upload.wikimedia.org/wikipedia/",
  "https://thumb.wikimedia.org/wikipedia/",
];
export default defineFacet((_host, self) => {
  self.contribute(Http, {
    csp: {
      "connect-src": [
        "https://api.artic.edu/api/v1/artworks/search",
        "https://en.wikipedia.org/w/api.php",
        ...images,
      ],
      "img-src": images,
    },
  });
});
