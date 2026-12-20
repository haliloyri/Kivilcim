// Story artwork lives in the public R2 bucket `albor-images`, served via img.alborapp.com
// (upload with scripts/upload-story-images.sh). Only stories listed here have artwork;
// add a story's id after uploading its three crops, or the app shows a category cover.
import { getCategoryCover } from './categoryImages';

const STORY_IMAGE_BASE_URL = 'https://img.alborapp.com/stories';

const STORY_IMAGE_IDS = new Set([
  1059, 1061, 1062, 1064, 1066, 1072, 1076, 1078, 1079, 1080, 1085, 1091, 1096, 1099, 1101,
  1108, 1115, 1116, 1123, 1129, 1143, 1152, 1161, 1162, 1170, 1182, 1193, 1205, 1209, 1215,
  1219, 1221, 1222, 1233, 1242, 1246, 1258, 1264, 1279, 1284, 1298, 1303, 1320, 1321, 1328,
  1331, 1333, 1339, 1342, 1363, 1369, 1371, 1378, 1384, 1390, 1402, 1403, 1426, 1438, 1456,
  1463, 1467, 1483, 1489, 1501, 1504, 1526, 1527, 1534, 1535, 1536, 1543, 1544, 1545, 1558,
  1559, 1560, 1573, 1600, 1633, 1643, 1663, 1692, 1693, 1694, 1695, 1696, 1697, 1698, 1700,
  1703, 1704, 1707, 1710, 1711, 1715, 1720, 1729, 1732, 1733, 1734, 1741, 1742, 1743, 1747,
  1748, 1749, 1750, 1754, 1756, 1759, 1760, 1765, 1774, 1776, 1778, 1781, 1786, 1788, 1813,
  1829, 1830, 1831, 1832, 1835, 1850, 1856, 1860, 1865, 1866, 1875, 1877, 1879, 1881, 1882,
  1885, 1886, 1892, 1893, 1895, 1897, 1908, 1914, 1919, 1920, 1930, 1931, 1934, 1935, 1943,
  1944, 1949, 1954, 1968, 1969, 1973, 1975, 1978, 1992, 1993, 1994, 1995, 1996, 1997, 2002,
  2003, 2007, 2012, 2014, 2017, 2022, 2023, 2044, 2052, 2053, 2060, 2064, 2068, 2069, 2089,
  2090, 2099, 2102, 2114, 2115, 2128, 2134, 2139, 2140, 2141, 2142, 2145, 2146, 2147, 2148,
  2149, 2168, 2171, 2176, 2177, 2181, 2190, 2196, 2197, 2209, 2211, 2212, 2213, 2229, 2230,
  2232, 2234, 2235, 2236, 2237, 2239, 2242, 2243, 2246, 2248, 2268, 2275, 2294, 2295, 2296,
  2297, 2299, 2301, 2302, 2313, 2317, 2318, 2320, 2321, 2327, 2332, 2336, 2338, 2345, 2350,
  2351, 2361, 2362, 2363, 2365, 2367, 2381, 2386, 2395,
]);

/** URL of the story's own artwork, cropped closest to the box's width / height ratio; null when it has none. */
export const getStoryArtworkUri = (storyId, ratio) => {
  const id = Number(storyId);
  if (!STORY_IMAGE_IDS.has(id)) return null;
  const crop = ratio < 1.17 ? '1x1' : ratio < 1.55 ? '4x3' : '16x9';
  return `${STORY_IMAGE_BASE_URL}/${id}/${id}-${crop}.webp`;
};

/**
 * Remote artwork whose crop is closest to the box's width / height ratio.
 * Without artwork: the category cover when catName is given, else null.
 */
export const getStoryImage = (storyId, ratio, catName) => {
  const uri = getStoryArtworkUri(storyId, ratio);
  if (uri) return { uri };
  return catName ? getCategoryCover(catName) : null;
};
