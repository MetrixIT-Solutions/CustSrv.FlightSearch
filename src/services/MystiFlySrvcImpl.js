
/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const { v4: uuidv4 } = require('uuid');

const SetRes = require('../SetRes');
var config = require('config');

const setSearchData = (tData, res, reqBody, callback) => {
  const travelType = reqBody.searchQuery.travelType;
  if(travelType == 'Multicity'){
    setResData(tData, res, reqBody, callback);
  } else {
    setResData(tData, res, reqBody, data => {
      const result = SetRes.responseData(data);
      callback(result);
    });
  }
}

module.exports = {
  setSearchData
};

const setResData = (tData, resData, reqBody, cb) => {
  const travelType = reqBody.searchQuery.travelType;
  if (travelType == 'Round Trip') {
    setData(0, tData, resData, [], reqBody, (res) => {
      const resData = { COMBO: res };
      const rtData = finalResData(resData, reqBody.searchQuery);
      cb(rtData);
    });
  } else if(travelType == 'Multicity'){
    setData(0, tData, resData, [], reqBody, cb);
  } else {
    setData(0, tData, resData, [], reqBody, (res) => {
      const oData = finalResData({ ONEWAY: res }, reqBody.searchQuery);
      cb(oData);
    });
  }
}

const finalResData = (data, reqBody) => {
  return {
    gdsProvider: '',
    consolidator: 'gds3',
    cabinClass: reqBody.cabinClass,
    paxInfo: reqBody.paxInfo,
    routeType: reqBody.travelType,
    ...data
  };
}

const setData = (i, tData, resData, result, reqBody, cb) => {
  if (i < resData.PricedItineraries.length) {
    const priceIdItnryData = resData.PricedItineraries[i];
    const originDestOptions = priceIdItnryData.OriginDestinationOptions;
    const id = uuidv4();
    setFlightsData(0, originDestOptions, id, resData, priceIdItnryData, [], result, reqBody, tData, (resObj) => {
      result.push(...resObj);
      setData(i + 1, tData, resData, result, reqBody, cb)
    });
  } else {
    cb(result);
  }
}

const setFlightsData = (i, originDestOptions, id,  totalResData, priceIdItnryData, result, result1, reqBody, tData, callback) => {
  const travelType = reqBody.searchQuery && reqBody.searchQuery.travelType
  if (travelType == 'Round Trip') {
    const oneWay = originDestOptions && originDestOptions.length && originDestOptions[0].FlightSegments;
    const returnD = originDestOptions && originDestOptions.length && originDestOptions[1].FlightSegments;
    const id1 = uuidv4();
    const returnData = returnD.map((item) => ({ ...item, isRs: true, id: id1 }));
    const segmentsData = [...oneWay, ...returnData];
    setFlightSegmentData(0, priceIdItnryData, id, totalResData, segmentsData, [], '', (resObj) => {
      const data = setTotalPriceData(priceIdItnryData, reqBody, tData);
      result.push({ sInfo: resObj.result, routeID: resObj.routeID, totalPriceInfo: [data], gdsProvider: '', consolidator: 'gds3', FareType: priceIdItnryData.AirItineraryPricingInfo.FareType });
      callback(result);
    })
  } else {
    const flightSegmentsData = originDestOptions && originDestOptions.length && originDestOptions[0].FlightSegments;
    setFlightSegmentData(0, priceIdItnryData, id,  totalResData, flightSegmentsData, [], '', (resObj) => {
      const data = setTotalPriceData(priceIdItnryData, reqBody, tData);
      result.push({ sInfo: resObj.result, routeID: resObj.routeID, totalPriceInfo: [data], gdsProvider: '', consolidator: 'gds3', FareType: priceIdItnryData.AirItineraryPricingInfo.FareType });
      callback(result);
    })
  } 
}

const setFlightSegmentData = (i, priceIdItnryData, id, totalResData, segemntData, result, routeID, callback) => {
  if (i < segemntData.length) {
    const flightSegment = segemntData[i];
    const setData = setSegmentData(totalResData, priceIdItnryData, id, flightSegment);
    result.push(setData);
    routeID = routeID + setData.fD.fNum + setData.dInfo.code + setData.aInfo.code;
    setFlightSegmentData(i + 1, priceIdItnryData, id, totalResData, segemntData, result, routeID, callback)
  } else {
    callback({result, routeID});
  }
}

const setSegmentData = (totalResData, priceIdItnryData, id, flightSegment) => {
  const itrMdtStops = flightSegment.StopQuantityInformations?.length > 0 ? flightSegment.StopQuantityInformations.map(it => it.LocationCode) : [];
  return {
    id: flightSegment.id ? flightSegment.id : id,
    ConversationId: totalResData.ConversationId,
    fD: { aInfo: { name: '', code: flightSegment.MarketingAirlineCode, isLcc: '' }, fNum: flightSegment.FlightNumber },
    eType: '',
    stops: flightSegment.StopQuantity,
    itrMdtStops,
    tDuration: flightSegment.JourneyDuration,
    duration: flightSegment.Duration ? flightSegment.Duration : 0, so: [],
    aInfo: { code: flightSegment.ArrivalAirportLocationCode, name: '', city: '', cityCode: flightSegment.ArrivalAirportLocationCode },
    dInfo: { code: flightSegment.DepartureAirportLocationCode, name: '', city: '', cityCode: flightSegment.DepartureAirportLocationCode },
    dDtStr: flightSegment.DepartureDateTime,
    aDtStr: flightSegment.ArrivalDateTime,
    oB: flightSegment.OperatingAirline && flightSegment.OperatingAirline.Code ? { code: flightSegment.OperatingAirline.Code, name: '' } : {},
    marketingInfo: { code: flightSegment.MarketingAirlineCode, name: flightSegment.MarketingAirlineCode },
    loTime: flightSegment.LayoverTime ? flightSegment.LayoverTime : '', iand: flightSegment.iand ? flightSegment.iand : '', sNum: flightSegment.sN ? flightSegment.sN : '',
    isRs: flightSegment.isRs ? true : false,
    ssrInfo: flightSegment.ssrInfo ? flightSegment.ssrInfo : {},
    noOfSeats: flightSegment.SeatsRemaining && flightSegment.SeatsRemaining.Number,
    totalTravelDuration: 0,
    bkgClass: '',
    cabinClass: flightSegment.CabinClassType,
    brandName: '',
    brandId: '',
    baggageAllowance: [],
    baggageDesc1: '', baggageDesc2: '',
    longLayOverFlight: false
  };
}

const setTotalPriceData = (priceData, reqBody, tData) => {
  const brandFares = priceData;
  const routeInfos = reqBody.searchQuery.routeInfos
  const cabinClass = reqBody.searchQuery && reqBody.searchQuery.cabinClass;
  const fares = brandFares.AirItineraryPricingInfo?.PTC_FareBreakdowns ? brandFares.AirItineraryPricingInfo?.PTC_FareBreakdowns : [];
  const adultInfo = fares?.filter(item5 => item5.PassengerTypeQuantity.Code === 'ADT');
  const childInfo = fares?.filter(item5 => item5.PassengerTypeQuantity.Code === 'CHD');
  const inFantInfo = fares?.filter(item5 => item5.PassengerTypeQuantity.Code === 'INF');

  const adultData = adultInfo && adultInfo.length > 0 ? adultInfo[0] : {};
  const childData = childInfo  && childInfo.length > 0 ? childInfo[0] : {};
  const inFantData = inFantInfo && inFantInfo.length > 0 ? inFantInfo[0] : {}
  const trvlBsfr = setTrvlsBsFrs(adultData, childData, inFantData, cabinClass);

  //---Adult
  const ATAF = adultData.PassengerFare?.TotalFare?.Amount - adultData.PassengerFare?.EquivFare?.Amount;
  const adDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (trvlBsfr.ap * tData.dp) : (trvlBsfr.ap * config.aPer)) : (trvlBsfr.ap * config.rPer);
  const adDifferenceAmount = parseFloat(adDifference.toFixed(2));
  const ABF = parseFloat(adultData.PassengerFare?.EquivFare?.Amount) + parseFloat(adDifferenceAmount);
  const ATMF = trvlBsfr.AMF + parseFloat(ATAF);
  const ACC = Math.ceil(parseFloat((ABF + ATAF) * 0.0327).toFixed(2));

  //---Child
  const CTAF = childData.PassengerFare?.TotalFare?.Amount - childData.PassengerFare?.EquivFare?.Amount;
  const cdDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (trvlBsfr.cp * tData.dp) : (trvlBsfr.cp * config.aPer)) : (trvlBsfr.cp * config.rPer);
  const cdDifferenceAmount = parseFloat(cdDifference.toFixed(2));
  const CBF = parseFloat(childData.PassengerFare?.EquivFare?.Amount) + parseFloat(cdDifferenceAmount);
  const CTMF = trvlBsfr.CMF + parseFloat(CTAF);
  const CCC = CBF ? Math.ceil(parseFloat((CBF + CTAF) * 0.0327).toFixed(2)) : 0;

  //---Infant
  const ITAF = inFantData.PassengerFare?.TotalFare?.Amount - inFantData.PassengerFare?.EquivFare?.Amount;
  const ifDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (trvlBsfr.ip * tData.dp) : (trvlBsfr.ip * config.aPer)) : (trvlBsfr.ip * config.rPer);
  const ifDifferenceAmount = parseFloat(ifDifference.toFixed(2));
  const IBF = parseFloat(inFantData.PassengerFare?.EquivFare?.Amount) + parseFloat(ifDifferenceAmount);
  const ITMF = trvlBsfr.IMF + parseFloat(ITAF);
  const ICC = IBF ? Math.ceil(parseFloat((IBF + ITAF) * 0.0327).toFixed(2)) : 0;

  const exchangeData = adultData.PenaltiesInfo.filter(item => item.PenaltyType == 'Exchange');
  const exchange = exchangeData && exchangeData.length > 0 ? exchangeData[0] : {};
  const baggageAllowance = {};
  const code = routeInfos[0].fromCityOrAirport.code + '-' + routeInfos[0].toCityOrAirport.code;
  const baggageData = [
    { noOfPieces: adultData.BaggageInfo[0], description1: adultData.BaggageInfo[0], description2: '', type: 'CHECKIN' },
    { noOfPieces: adultData.CabinBaggageInfo[0], description1: adultData.CabinBaggageInfo[0], description2: '', type: 'CARRYON' }
  ]
  baggageAllowance[code] = baggageData;
  return {
    id: brandFares.AirItineraryPricingInfo.FareSourceCode ? brandFares.AirItineraryPricingInfo.FareSourceCode : '', 
    fIdentifier: brandFares.FareType ? brandFares.FareType : '',
    brandFareAttributeId: brandFares.brandFareAttributeId ? brandFares.brandFareAttributeId : '',
    brandName: brandFares.BrandName ? brandFares.BrandName : '',
    fareAttribute: {
      brandName: brandFares.BrandName ? brandFares.BrandName : '', 
      brandFareAttributeId: brandFares.brandFareAttributeId ? brandFares.brandFareAttributeId : '', 
      id: brandFares.FareId ? brandFares.FareId : '', 
      cabinId: brandFares.CabinId ? brandFares.CabinId : '', 
      nonBrandedFare: brandFares.nonBrandedFare ? brandFares.nonBrandedFare : '',
      aFare: {    
      BeforeExchangePenaltyAllowed: exchange.Allowed,
      BeforeExchangePenalty: exchange.Amount ? exchange.Amount : 0,
      BeforeRefundPenaltyAllowed: false,
      BeforeRefundPenalty: 0,
      CurrencyCode: exchange.CurrencyCode
      },
      cFare: childData, 
      iFare: inFantData
    },
    fDetail: {
      ADInfo: {cabinClass, baggageAllowance, 
      frC: {TF: (ABF + ATAF + ACC), BF: ABF, ACC, TAF: ATAF, MF: trvlBsfr.AMF, MT: ATAF, TMF: (ATMF + ACC), AF: adDifferenceAmount, NF: Math.ceil(parseFloat(adultData.PassengerFare?.TotalFare?.Amount * 1.0327).toFixed(2))}},
      CHInfo: childData.PassengerTypeQuantity?.Code ? {cabinClass, baggageAllowance: childData.BaggageInfo, frC: {TF: (CBF + CTAF + CCC), BF: CBF, CCC, TAF: CTAF, MF: trvlBsfr.CMF, MT: CTAF, TMF: (CTMF + CCC), AF: cdDifferenceAmount}} : {},
      IFInfo: inFantData.PassengerTypeQuantity?.Code ? {cabinClass, baggageAllowance: inFantData.BaggageInfo, frC: {TF: (IBF + ITAF + ICC), BF: IBF, ICC, TAF: ITAF, MF: trvlBsfr.IMF, MT: ITAF, TMF: (ITMF + ICC), AF: ifDifferenceAmount}}: {}
    }
  };
}

const setTrvlsBsFrs = (aFare, cFare, iFare, cabin) => {
  const adef = aFare.PassengerFare?.EquivFare?.Amount ? parseFloat(aFare.PassengerFare?.EquivFare?.Amount) : 0;
  const cef = cFare.PassengerFare?.EquivFare?.Amount ? parseFloat(cFare.PassengerFare?.EquivFare?.Amount) : 0;
  const ief =  iFare.PassengerFare?.EquivFare?.Amount ? parseFloat(iFare.PassengerFare?.EquivFare?.Amount) : 0;
  let ap = 0, cp = 0, ip = 0;
  switch (cabin) {
    case 'ECONOMY':
      ap = (adef > 0 && adef <= 100) ? (10 * 1.05) : ((adef > 100 && adef <= 300) ? (20 * 1.05) : ((adef > 300 && adef <= 500) ? (35 * 1.05) : ((adef > 500 && adef <= 1000) ? (65 * 1.05) : ((adef > 1000 && adef <= 1500) ? (100 * 1.05) : (adef > 1500) ? (130 * 1.05) : 0))));
      cp = (cef > 0 && cef <= 100) ? (8 * 1.05) : ((cef > 100 && cef <= 300) ? (18 * 1.05) : ((cef > 300 && cef <= 500) ? (30 * 1.05) : ((cef > 500 && cef <= 1000) ? (60 * 1.05) : ((cef > 1000 && cef <= 1500) ? (90 * 1.05) : (cef > 1500) ? (120 * 1.05) : 0))));
      ip = (ief > 0 && ief <= 100) ? (6 * 1.05) : ((ief > 100 && ief <= 300) ? (15 * 1.05) : ((ief > 300 && ief <= 500) ? (25 * 1.05) : ((ief > 500 && ief <= 1000) ? (55 * 1.05) : ((ief > 1000 && ief <= 1500) ? (80 * 1.05) : (ief > 1500) ? (110 * 1.05) : 0))));
      break;
    case 'BUSINESS':
      ap = (adef > 0 && adef <= 500) ? (20 * 1.05) : ((adef > 500 && adef <= 1000) ? (55 * 1.05) : ((adef > 1000 && adef <= 1500) ? (120 * 1.05) : ((adef > 1500 && adef <= 2000) ? (100 * 1.05) : ((adef > 2000 && adef <= 3000) ? (100 * 1.05) : (adef > 3000) ? (120 * 1.05) : 0))));
      cp = (cef > 0 && cef <= 500) ? (18 * 1.05) : ((cef > 500 && cef <= 1000) ? (50 * 1.05) : ((cef > 1000 && cef <= 1500) ? (110 * 1.05) : ((cef > 1500 && cef <= 2000) ? (90 * 1.05) : ((cef > 2000 && cef <= 3000) ? (90 * 1.05) : (cef > 3000) ? (110 * 1.05) : 0))));
      ip = (ief > 0 && ief <= 500) ? (16 * 1.05) : ((ief > 500 && ief <= 1000) ? (45 * 1.05) : ((ief > 1000 && ief <= 1500) ? (100 * 1.05) : ((ief > 1500 && ief <= 2000) ? (80 * 1.05) : ((ief > 2000 && ief <= 3000) ? (80 * 1.05) : (ief > 3000) ? (100 * 1.05) : 0))));
      break;
    case 'FIRST':
      ap = (adef > 0 && adef <= 1000) ? (50 * 1.05) : ((adef > 1000 && adef <= 2000) ? (120 * 1.05) : ((adef > 2000 && adef <= 3000) ? (90 * 1.05) : ((adef > 3000 && adef <= 4000) ? (120 * 1.05) : (adef > 4000) ? (135 * 1.05) : 0)));
      cp = (cef > 0 && cef <= 1000) ? (45 * 1.05) : ((cef > 1000 && cef <= 2000) ? (110 * 1.05) : ((cef > 2000 && cef <= 3000) ? (80 * 1.05) : ((cef > 3000 && cef <= 4000) ? (110 * 1.05) : (cef > 4000) ? (120 * 1.05) : 0)));
      ip = (ief > 0 && ief <= 1000) ? (40 * 1.05) : ((ief > 1000 && ief <= 2000) ? (100 * 1.05) : ((ief > 2000 && ief <= 3000) ? (70 * 1.05) : ((ief > 3000 && ief <= 4000) ? (100 * 1.05) : (ief > 4000) ? (100 * 1.05) : 0)));
      break;
    case 'PREMIUM ECONOMY':
      ap = (adef > 0 && adef <= 300) ? (12 * 1.05) : ((adef > 300 && adef <= 500) ? (35 * 1.05) : ((adef > 500 && adef <= 1000) ? (65 * 1.05) : ((adef > 1000 && adef <= 1500) ? (100 * 1.05) : ((adef > 1500 && adef <= 2000) ? (110 * 1.05) : (adef > 2000) ? (130 * 1.05) : 0))));
      cp = (cef > 0 && cef <= 300) ? (10 * 1.05) : ((cef > 300 && cef <= 500) ? (30 * 1.05) : ((cef > 500 && cef <= 1000) ? (60 * 1.05) : ((cef > 1000 && cef <= 1500) ? (90 * 1.05) : ((cef > 1500 && cef <= 2000) ? (100 * 1.05) : (cef > 2000) ? (120 * 1.05) : 0))));
      ip = (ief > 0 && ief <= 300) ? (8 * 1.05) : ((ief > 300 && ief <= 500) ? (25 * 1.05) : ((ief > 500 && ief <= 1000) ? (55 * 1.05) : ((ief > 1000 && ief <= 1500) ? (80 * 1.05) : ((ief > 1500 && ief <= 2000) ? (95 * 1.05) : (ief > 2000) ? (110 * 1.05) : 0))));
      break;
    default:
      ap = (adef > 0 && adef <= 100) ? (10 * 1.05) : ((adef > 100 && adef <= 300) ? (20 * 1.05) : ((adef > 300 && adef <= 500) ? (35 * 1.05) : ((adef > 500 && adef <= 1000) ? (65 * 1.05) : ((adef > 1000 && adef <= 1500) ? (100 * 1.05) : (adef > 1500) ? (130 * 1.05) : 0))));
      cp = (cef > 0 && cef <= 100) ? (8 * 1.05) : ((cef > 100 && cef <= 300) ? (18 * 1.05) : ((cef > 300 && cef <= 500) ? (30 * 1.05) : ((cef > 500 && cef <= 1000) ? (60 * 1.05) : ((cef > 1000 && cef <= 1500) ? (90 * 1.05) : (cef > 1500) ? (120 * 1.05) : 0))));
      ip = (ief > 0 && ief <= 100) ? (6 * 1.05) : ((ief > 100 && ief <= 300) ? (15 * 1.05) : ((ief > 300 && ief <= 500) ? (25 * 1.05) : ((ief > 500 && ief <= 1000) ? (55 * 1.05) : ((ief > 1000 && ief <= 1500) ? (80 * 1.05) : (ief > 1500) ? (110 * 1.05) : 0))));
      break;
  }
  return { AMF: (adef + ap), CMF: (cef + cp), IMF: (ief + ip), ap, cp, ip }; // ap: Adult Profit
}
