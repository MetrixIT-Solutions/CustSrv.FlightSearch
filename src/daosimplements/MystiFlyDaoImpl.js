/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

var moment = require('moment');
var config = require('config');

const setMystiFlySearchReq = (travelType, reqBody, userAgentInfo) => {
  const currentDateTime  = moment.utc().format('YYYYMMDDHHmmss')
  const CabinPreference = reqBody.cabinClass == 'ECONOMY' ? 'Y' : reqBody.cabinClass == 'BUSINESS' ? 'C' : reqBody.cabinClass == 'FIRST' ? 'F' : 'S';
  const OriginDestinationInformations = setFlightsData(reqBody.routeInfos);
  const AirTripType = travelType == 'Multicity' ? 'Circle' : travelType == 'Round Trip' ? 'Return' : 'OneWay';
  const PassengerTypeQuantities = [];
  reqBody.paxInfo.ADULT && PassengerTypeQuantities.push({ Code: 'ADT', Quantity: reqBody.paxInfo.ADULT });
  reqBody.paxInfo.CHILD && PassengerTypeQuantities.push({ Code: 'CHD', Quantity: reqBody.paxInfo.CHILD });
  reqBody.paxInfo.INFANT && PassengerTypeQuantities.push({ Code: 'INF', Quantity: reqBody.paxInfo.INFANT });
  const obj = {
    OriginDestinationInformations, TravelPreferences: { CabinPreference, AirTripType, MaxStopsQuantity: 'All' }, PricingSourceType: 'All',
    PassengerTypeQuantities, NearByAirports: true, RequestOptions: 'TwoHundred', Target: config.mystFlyTarget, ConversationId: travelType == 'Multicity' ?  '' : userAgentInfo.ipv4 + currentDateTime
  };
  return obj;
}

module.exports = {
  setMystiFlySearchReq
};

const setFlightsData = (routeInfos) => {
  const obj = routeInfos && routeInfos.length > 0 && routeInfos.map((item) => ({
    OriginLocationCode: item.fromCityOrAirport.code, DestinationLocationCode: item.toCityOrAirport.code, DepartureDateTime: new Date(item.travelDate)
  }));
  return obj;
}