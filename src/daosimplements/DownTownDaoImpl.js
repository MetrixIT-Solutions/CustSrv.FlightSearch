/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */


const setDownTownSearchReq = (reqBody) => {
  const cabinData = reqBody.cabinClass == 'ECONOMY' ? ['economy'] : reqBody.cabinClass == 'BUSINESS' ? ['business'] : reqBody.cabinClass == 'FIRST' ? ['first'] : ['premium']
  const flights = setFlightsData(reqBody.routeInfos);

  const obj = {
    cabin: cabinData, carriers: 'any', exclude_basic_economy: true, fare_types: 'any',
    passengers: { adults: reqBody.paxInfo.ADULT, children: reqBody.paxInfo.CHILD, infants: reqBody.paxInfo.INFANT },
    flights,
    // sources: ['amadeus']
  }
  return obj
}

module.exports = {
  setDownTownSearchReq
};

const setFlightsData = (routeInfos) => {
  const obj = routeInfos && routeInfos.length > 0 && routeInfos.map((item) => ({
    from: item.fromCityOrAirport.code, to: item.toCityOrAirport.code, date: item.travelDate
  }))
  return obj;
}