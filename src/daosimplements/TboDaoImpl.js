/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

var moment = require('moment');

const setTboData = (travelType, reqBody, userAgentInfo) => {
  const PaxDetails = { AdultCount:  reqBody.paxInfo.ADULT, InfantCount: reqBody.paxInfo.INFANT, ChildCount:  reqBody.paxInfo.CHILD};
  const JourneyType = travelType == 'Round Trip' ? 2 : travelType == 'Multicity' ? 3 : 1;
  const Segments = setSegmentsData(reqBody);
  const obj = { EndUserIp : userAgentInfo.ipv4,  ...PaxDetails, JourneyType, Segments}
  return obj;
}

module.exports = {
  setTboData
};

const setSegmentsData = (reqBody) => {
  const routeInfos = reqBody.routeInfos;
  const result = routeInfos.map((item) => {
    const FlightCabinClass = reqBody.cabinClass === 'ECONOMY' ? '2' : reqBody.cabinClass === 'PREMIUM ECONOMY' ? '3': reqBody.cabinClass == 'FIRST' ? '6': reqBody.cabinClass == 'BUSINESS' ? '4' : '1'
    return ({
      Origin: item.fromCityOrAirport.code, Destination: item.toCityOrAirport.code, PreferredDepartureTime: moment.utc(item.travelDate).format('YYYY-MM-DD HH:mm:ss'), FlightCabinClass
    })
  });
  return result;
}
