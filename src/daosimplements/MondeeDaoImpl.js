/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */


const setMondiData = (travelType, reqBody) => {
  const PaxDetails = { NoOfAdults: { count: reqBody.paxInfo.ADULT }, NoOfInfants: { count: reqBody.paxInfo.INFANT, age: 0 }, NoOfChildren: { count: reqBody.paxInfo.CHILD, age: 0 } };
  const dtkData = travelType == 'Round Trip' ? {} : {DTK: true};
  const OriginDestination = setOriginalDestinationData(reqBody);
  const obj = {
    OtherInfo: { RequestedIP: "192.168.11.239", TransactionId: "123456" }, CurrencyInfo: { CurrencyCode: "USD"}, PaxDetails, OriginDestination, Incremental: false, NearLocations: true, BrandedFares: true, ...dtkData}
  return obj;
}

module.exports = {
  setMondiData
};

const setOriginalDestinationData = (reqBody) => {
  const routeInfos = reqBody.routeInfos;
  const result = routeInfos.map((item) => {
    const parts = item.travelDate.split('-');
    const DepartureTime = `${parts[2]}/${parts[1]}/${parts[0]}`;
    return ({
      DepartureLocationCode: item.fromCityOrAirport.code, ArrivalLocationCode: item.toCityOrAirport.code, DepartureTime, CabinClass: reqBody.cabinClass === 'ECONOMY' ? 'E' : reqBody.cabinClass === 'PREMIUM ECONOMY' ? 'P': reqBody.cabinClass == "FIRST" ? 'F': 'B'
    })
  })
  return result
}
