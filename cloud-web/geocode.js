export async function geocodeAddress(address, key, fetcher = fetch) {
  const query = new URLSearchParams({
    text: address, filter: "countrycode:vn", format: "json", limit: "2", apiKey: key
  });
  const response = await fetcher(`https://api.geoapify.com/v1/geocode/search?${query}`);
  if (!response.ok) throw new Error(`Dịch vụ tra cứu trả lỗi ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data.results)) throw new Error("Dịch vụ tra cứu trả dữ liệu không hợp lệ");
  if (!data.results.length) return null;
  const result = data.results[0];
  if (result.country_code?.toLowerCase() !== "vn" ||
      !["building", "street"].includes(result.result_type) ||
      typeof result.rank?.confidence !== "number" || result.rank.confidence < 0.5 ||
      !Number.isFinite(result.lat) || !Number.isFinite(result.lon) ||
      result.lat < -90 || result.lat > 90 || result.lon < -180 || result.lon > 180) return null;
  return { lat: result.lat, lng: result.lon, matchedAddress: result.formatted || "", multiple: data.results.length > 1 };
}
