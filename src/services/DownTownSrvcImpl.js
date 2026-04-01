
/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const SetRes = require('../SetRes');
const { v4: uuidv4 } = require('uuid');
var config = require('config');

const setSearchData = (tData, res, reqBody, callback) => {
  if (reqBody.searchQuery.travelType == 'Multicity') {
    setResData(tData, res, reqBody, data => {
      callback(data);
    });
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

const setResData = (tData, data, reqBody, cb) => {
  const travelType = reqBody.searchQuery.travelType;
  if (travelType == 'Multicity') {
    setData(0, tData, data, [], reqBody, (res) => {
      cb(res);
    });
  } else if (travelType == 'Round Trip') {
    setData(0, tData, data, [], reqBody, (res) => {
      const oData = finalResData({ COMBO: res }, reqBody.searchQuery);
      cb(oData);
    });
  } else {
    setData(0, tData, data, [], reqBody, (res) => {
      const oData = finalResData({ ONEWAY: res }, reqBody.searchQuery);
      cb(oData);
    });
  }
}
const finalResData = (data, reqBody) => {
  return {
    gdsProvider: '',
    consolidator: 'gds2',
    cabinClass: reqBody.cabinClass,
    paxInfo: reqBody.paxInfo,
    routeType: reqBody.routeType,
    ...data
  }
}

const setData = (i, tData, resData, result, reqBody, cb) => {
  if (i < resData.offers.length) {
    const offersData = resData.offers[i];
    const flights = offersData.flights;
    setFlightsData(0, tData, flights, resData, offersData, [], reqBody, (resObj) => {
      result.push(...resObj);
      setData(i + 1, tData, resData, result, reqBody, cb)
    })
  } else {
    cb(result)
  }
}

const setFlightsData = (i, tData, flightsData, totalResData, offersData, result, reqBody, callback) => {
  const travelType = reqBody.searchQuery.travelType;
  if (travelType == 'Round Trip') {
    const oneWayData = flightsData[0];
    const returnData = flightsData[1];
    const oneWaySegementsData = oneWayData.segments;
    const returnSegementsData = returnData.segments;
    const oneWay = [];
    const rtrnData = [];
    let id = uuidv4();
    let id1 = uuidv4() 
    oneWaySegementsData && oneWaySegementsData.length > 0 && oneWaySegementsData.map((item1, i) => {
      const data1 = totalResData.flight_segments.find((item, index) => index == item1);
      oneWay.push({ ...data1, id})
    });
    returnSegementsData && returnSegementsData.length > 0 && returnSegementsData.map((item1, i) => {
      const data1 = totalResData.flight_segments.find((item, index) => index == item1);
      rtrnData.push({ ...data1, isRs: true , id: id1})
    });
    const totalData = [...oneWay, ...rtrnData]
    setFlightSegmentData(0, offersData,  totalData, [], '', (resObj) => {
      const data2 = setTotalPriceData(totalData, tData, offersData, reqBody);
      result.push({ sInfo: resObj.result, totalPriceInfo: [data2], routeID: resObj.routeID, gdsProvider: '', consolidator: 'gds2' })
      callback(result)
    });
  } else {
    const data = flightsData[0];
    const segementsData = data.segments;
    const array = [];
    let id = uuidv4();
    segementsData && segementsData.length > 0 && segementsData.map((item1, i) => {
      const data1 = totalResData.flight_segments.find((item, index) => index == item1);
      array.push({ ...data1, id })
    });
    setFlightSegmentData(0, offersData, array, [], '', (resObj) => {
      const data2 = setTotalPriceData(array, tData, offersData, reqBody);
      result.push({ sInfo: resObj.result, totalPriceInfo: [data2], routeID: resObj.routeID, gdsProvider: '', consolidator: 'gds2' })
      callback(result)
    });
  }

}

const setFlightSegmentData = (i, offersData, segemntData, result, routeID, callback) => {
  if (i < segemntData.length) {
    const flightSegment = segemntData[i];
    const setData = setSegmentData(flightSegment);
    result.push(setData);
    routeID = routeID + setData.fD.fNum + setData.dInfo.code + setData.aInfo.code;
    setFlightSegmentData(i + 1, offersData, segemntData, result, routeID, callback)
  } else {
    callback({ result, routeID });
  }
}

const setSegmentData = (flightSegment) => {
  return {
    id: flightSegment.id,
    fD: { aInfo: { name: flightSegment.marketing_carrier && flightSegment.marketing_carrier.name, code: flightSegment.marketing_carrier.iata, isLcc: '' }, fNum: flightSegment.flight_code },
    eType: flightSegment.AirEquipmentType ? flightSegment.AirEquipmentType : '',
    stops: flightSegment.NoOfStops ? flightSegment.NoOfStops : '',
    tDuration: flightSegment.DurationInMinutes ? flightSegment.DurationInMinutes : 0,
    duration: flightSegment.Duration ? flightSegment.Duration : 0, so: [],
    aInfo: { code: flightSegment.arrival_point.iata, name: flightSegment.arrival_point.city, city: flightSegment.arrival_point.city, cityCode: flightSegment.arrival_point.iata },
    dInfo: { code: flightSegment.departure_point.iata, name: flightSegment.departure_point.city, city: flightSegment.departure_point.city, cityCode: flightSegment.departure_point.iata },
    dDtStr: flightSegment.departure_point.timestamp,
    aDtStr: flightSegment.arrival_point.timestamp,
    oB: flightSegment.operating_carrier && flightSegment.operating_carrier.iata ? { code: flightSegment.operating_carrier.iata, name: flightSegment.operating_carrier.name } : {},
    marketingInfo: flightSegment.marketing_carrier && flightSegment.marketing_carrier.iata ? { code: flightSegment.marketing_carrier.iata, name: flightSegment.marketing_carrier.name } : {},
    loTime: flightSegment.LayoverTime ? flightSegment.LayoverTime : 0, iand: flightSegment.iand ? flightSegment.iand : '', sNum: flightSegment.sN ? flightSegment.sN : '',
    isRs: flightSegment.isRs ? true : false,
    ssrInfo: flightSegment.ssrInfo ? flightSegment.ssrInfo : {},
    noOfSeats: flightSegment.NoOfSeats ? flightSegment.NoOfSeats : 0,
    totalTravelDuration: 0,
    bkgClass: flightSegment.booking_class ? flightSegment.booking_class : '',
    cabinClass: flightSegment.cabin ? flightSegment.cabin : '',
    brandName: flightSegment.BrandName ? flightSegment.BrandName : '',
    brandId: flightSegment.BrandId ? flightSegment.BrandId : '',
    baggageAllowance: flightSegment.baggage && flightSegment.baggage.adult && flightSegment.baggage.adult.length ? flightSegment.baggage.adult[0].unit : '',
    baggageDesc1: '', baggageDesc2: '',
    longLayOverFlight: ''
  }
}  

const setTotalPriceData = (segmentData, tData, offersData, reqBody) => {
  const cabinClass = reqBody.searchQuery && reqBody.searchQuery.cabinClass;
  const routeInfos = reqBody.searchQuery.routeInfos
  const tFares = offersData.price;
  const adultFare = tFares.airline_base_fare_per_pax?.adult ? tFares.airline_base_fare_per_pax?.adult : 0;
  const childFare = tFares.airline_base_fare_per_pax?.child ? tFares.airline_base_fare_per_pax?.child : 0;
  const infFare = tFares.airline_base_fare_per_pax?.infant ? tFares.airline_base_fare_per_pax?.infant : 0;
  const pfares = tFares.pricing_options.passenger_cc_single_payment;
  const ATAF = pfares.passenger_per_pax.adult ? pfares.passenger_per_pax.adult - adultFare : 0;
  const CTAF = pfares.passenger_per_pax.child ? pfares.passenger_per_pax.child - childFare : 0;
  const ITAF = pfares.passenger_per_pax.infant ? pfares.passenger_per_pax.infant - infFare : 0;
  const AMF = pfares.passenger_per_pax.adult - ATAF;
  const CMF = pfares.passenger_per_pax.child ? pfares.passenger_per_pax.child - CTAF : 0;
  const IMF = pfares.passenger_per_pax.infant ? pfares.passenger_per_pax.infant - ITAF : 0;
  const trvlBsfr = setTrvlsBsFrs(AMF, CMF, IMF, cabinClass);

  //  -----adult
  const adDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (trvlBsfr.ap > 10 ? trvlBsfr.ap * tData.dp : (10 * tData.dp + (Math.floor(Math.random() * 99)/100))) : (trvlBsfr.ap > 10 ? trvlBsfr.ap * config.aPer : (config.aAmt + (Math.floor(Math.random() * 99)/100)))) : (trvlBsfr.ap > 10 ? trvlBsfr.ap * config.rPer : (config.rAmt+ (Math.floor(Math.random() * 99)/100)));
  const adDifferenceAmount = parseFloat(adDifference.toFixed(2));
  const ABF = parseFloat(AMF) + parseFloat(adDifferenceAmount);
  const ATMF = parseFloat(pfares.passenger_per_pax.adult) + parseFloat(trvlBsfr.ap);

  //  -----child
  const cdDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (trvlBsfr.cp > 10 ? trvlBsfr.cp * tData.dp : (10 * tData.dp + (Math.floor(Math.random() * 99)/100))) : (trvlBsfr.cp > 10 ? trvlBsfr.cp * config.aPer : (config.aAmt + (Math.floor(Math.random() * 99)/100)))) : (trvlBsfr.cp > 10 ? trvlBsfr.cp * config.rPer : (config.rAmt+ (Math.floor(Math.random() * 99)/100)));
  const cdDifferenceAmount = parseFloat(cdDifference.toFixed(2));
  const CBF = parseFloat(CMF) + parseFloat(cdDifferenceAmount);
  const CTMF = parseFloat(pfares.passenger_per_pax.child) + parseFloat(trvlBsfr.cp);

  //---Infant
  const ifDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (trvlBsfr.ip > 10 ? trvlBsfr.ip * tData.dp : (10 * tData.dp + (Math.floor(Math.random() * 99)/100))) : (trvlBsfr.ip > 10 ? trvlBsfr.ip * config.aPer : (config.aAmt + (Math.floor(Math.random() * 99)/100)))) : (trvlBsfr.ip > 10 ? trvlBsfr.ip * config.rPer : (config.rAmt+ (Math.floor(Math.random() * 99)/100)));
  const ifDifferenceAmount = parseFloat(ifDifference.toFixed(2));
  const IBF = parseFloat(IMF) + parseFloat(ifDifferenceAmount);
  const ITMF = parseFloat(pfares.passenger_per_pax.infant) + parseFloat(trvlBsfr.ip);

  const code =  routeInfos[0].fromCityOrAirport.code + '-' + routeInfos[0].toCityOrAirport.code;
  let baggageAllowance = {};
  baggageAllowance[code] = segmentData[0].baggage && segmentData[0].baggage.adult.length ? [{description1: segmentData[0].baggage && segmentData[0].baggage.adult[0].amount +  segmentData[0].baggage.adult[0].unit, type: 'CHECKIN'}] : [];
  
  return {
    id: offersData.digest ? offersData?.digest : '',
    fIdentifier: offersData.FareType ? offersData.FareType : '',
    brandFareAttributeId: offersData.brandFareAttributeId ? offersData.brandFareAttributeId : '',
    brandName: offersData.BrandName ? offersData.BrandName : '',
    fareAttribute: {
      brandName: offersData.BrandName ? offersData.BrandName : '',
      brandFareAttributeId: offersData.brandFareAttributeId ? offersData.brandFareAttributeId : '',
      id: offersData.digest ? offersData.digest : '', cabinId: offersData.CabinId ? offersData.CabinId : '', nonBrandedFare: offersData.nonBrandedFare ? offersData.nonBrandedFare : '',
      aFare: {    
        BeforeExchangePenaltyAllowed: offersData.fare_rules.adult.change ? offersData.fare_rules.adult.change.is_permitted  : false,
        BeforeExchangePenalty: 0,
        BeforeRefundPenaltyAllowed: offersData.fare_rules.adult.refund.is_permitted,
        BeforeRefundPenalty: 0,
      },
      cFare: {},
      iFare: {}
    },
    fDetail: {
      ADInfo: { cabinClass, baggageAllowance, frC: { TF: ABF + ATAF, BF: ABF, TAF: ATAF, MF: trvlBsfr.AMF, MT: ATAF, TMF: ATMF, AF: adDifferenceAmount} },
      CHInfo: pfares.passenger_per_pax.child ? { cabinClass, baggageAllowance, frC: { TF: CBF + CTAF, BF: CBF, TAF: CTAF, MF: trvlBsfr.CMF, MT: CTAF, TMF: CTMF, AF: cdDifferenceAmount } } : {},
      IFInfo: pfares.passenger_per_pax.infant ? { cabinClass, baggageAllowance, frC: { TF: IBF + ITAF, BF: IBF, TAF: ITAF, MF: trvlBsfr.IMF, MT: ITAF, TMF: ITMF, AF: ifDifferenceAmount} } : {}
    }
  }
}

const setTrvlsBsFrs = (aFare, cFare, iFare, cabin) => {
  const adef = aFare ? parseFloat(aFare) : 0;
  const cef = cFare ? parseFloat(cFare) : 0;
  const ief = iFare ? parseFloat(iFare) : 0;
  let ap = 0, cp = 0, ip = 0;
  switch (cabin) {
    case 'ECONOMY':
      ap = (adef > 0 && adef <= 100) ? (6 * 1.05) : ((adef > 100 && adef <= 300) ? (11 * 1.05) : ((adef > 300 && adef <= 500) ? (15 * 1.05) : ((adef > 500 && adef <= 1000) ? (21 * 1.05) : ((adef > 1000 && adef <= 1500) ? (30 * 1.05) : (adef > 1500) ? (40 * 1.05) : 0))));
      cp = (cef > 0 && cef <= 100) ? (6 * 1.05) : ((cef > 100 && cef <= 300) ? (11 * 1.05) : ((cef > 300 && cef <= 500) ? (15 * 1.05) : ((cef > 500 && cef <= 1000) ? (21 * 1.05) : ((cef > 1000 && cef <= 1500) ? (30 * 1.05) : (cef > 1500) ? (40 * 1.05) : 0))));
      ip = (ief > 0 && ief <= 100) ? (6 * 1.05) : ((ief > 100 && ief <= 300) ? (11 * 1.05) : ((ief > 300 && ief <= 500) ? (15 * 1.05) : ((ief > 500 && ief <= 1000) ? (21 * 1.05) : ((ief > 1000 && ief <= 1500) ? (30 * 1.05) : (ief > 1500) ? (40 * 1.05) : 0))));
      break;
    case 'BUSINESS':
      ap = (adef > 0 && adef <= 500) ? (20 * 1.05) : ((adef > 500 && adef <= 1000) ? (30 * 1.05) : ((adef > 1000 && adef <= 1500) ? (40 * 1.05) : ((adef > 1500 && adef <= 2000) ? (70 * 1.05) : ((adef > 2000 && adef <= 3000) ? (90 * 1.05) : (adef > 3000) ? (120 * 1.05) : 0))));
      cp = (cef > 0 && cef <= 500) ? (20 * 1.05) : ((cef > 500 && cef <= 1000) ? (30 * 1.05) : ((cef > 1000 && cef <= 1500) ? (40 * 1.05) : ((cef > 1500 && cef <= 2000) ? (70 * 1.05) : ((cef > 2000 && cef <= 3000) ? (90 * 1.05) : (cef > 3000) ? (120 * 1.05) : 0))));
      ip = (ief > 0 && ief <= 500) ? (20 * 1.05) : ((ief > 500 && ief <= 1000) ? (30 * 1.05) : ((ief > 1000 && ief <= 1500) ? (40 * 1.05) : ((ief > 1500 && ief <= 2000) ? (70 * 1.05) : ((ief > 2000 && ief <= 3000) ? (90 * 1.05) : (ief > 3000) ? (120 * 1.05) : 0))));
      break;
    case 'FIRST':
      ap = (adef > 0 && adef <= 1000) ? (30 * 1.05) : ((adef > 1000 && adef <= 2000) ? (60 * 1.05) : ((adef > 2000 && adef <= 3000) ? (90 * 1.05) : ((adef > 3000 && adef <= 4000) ? (120 * 1.05) : (adef > 4000) ? (150 * 1.05) : 0)));
      cp = (cef > 0 && cef <= 1000) ? (30 * 1.05) : ((cef > 1000 && cef <= 2000) ? (60 * 1.05) : ((cef > 2000 && cef <= 3000) ? (90 * 1.05) : ((cef > 3000 && cef <= 4000) ? (120 * 1.05) : (cef > 4000) ? (150 * 1.05) : 0)));
      ip = (ief > 0 && ief <= 1000) ? (30 * 1.05) : ((ief > 1000 && ief <= 2000) ? (60 * 1.05) : ((ief > 2000 && ief <= 3000) ? (90 * 1.05) : ((ief > 3000 && ief <= 4000) ? (120 * 1.05) : (ief > 4000) ? (150 * 1.05) : 0)));
      break;
    case 'PREMIUM ECONOMY':
      ap = (adef > 0 && adef <= 300) ? (12 * 1.05) : ((adef > 300 && adef <= 500) ? (22 * 1.05) : ((adef > 500 && adef <= 1000) ? (30 * 1.05) : ((adef > 1000 && adef <= 1500) ? (42 * 1.05) : ((adef > 1500 && adef <= 2000) ? (60 * 1.05) : (adef > 2000) ? (80 * 1.05) : 0))));
      cp = (cef > 0 && cef <= 300) ? (12 * 1.05) : ((cef > 300 && cef <= 500) ? (22 * 1.05) : ((cef > 500 && cef <= 1000) ? (30 * 1.05) : ((cef > 1000 && cef <= 1500) ? (42 * 1.05) : ((cef > 1500 && cef <= 2000) ? (60 * 1.05) : (cef > 2000) ? (80 * 1.05) : 0))));
      ip = (ief > 0 && ief <= 300) ? (12 * 1.05) : ((ief > 300 && ief <= 500) ? (22 * 1.05) : ((ief > 500 && ief <= 1000) ? (30 * 1.05) : ((ief > 1000 && ief <= 1500) ? (42 * 1.05) : ((ief > 1500 && ief <= 2000) ? (60 * 1.05) : (ief > 2000) ? (80 * 1.05) : 0))));
      break;
    default:
      ap = (adef > 0 && adef <= 100) ? (6 * 1.05) : ((adef > 100 && adef <= 300) ? (11 * 1.05) : ((adef > 300 && adef <= 500) ? (15 * 1.05) : ((adef > 500 && adef <= 1000) ? (21 * 1.05) : ((adef > 1000 && adef <= 1500) ? (30 * 1.05) : (adef > 1500) ? (40 * 1.05) : 0))));
      cp = (cef > 0 && cef <= 100) ? (6 * 1.05) : ((cef > 100 && cef <= 300) ? (11 * 1.05) : ((cef > 300 && cef <= 500) ? (15 * 1.05) : ((cef > 500 && cef <= 1000) ? (21 * 1.05) : ((cef > 1000 && cef <= 1500) ? (30 * 1.05) : (cef > 1500) ? (40 * 1.05) : 0))));
      ip = (ief > 0 && ief <= 100) ? (6 * 1.05) : ((ief > 100 && ief <= 300) ? (11 * 1.05) : ((ief > 300 && ief <= 500) ? (15 * 1.05) : ((ief > 500 && ief <= 1000) ? (21 * 1.05) : ((ief > 1000 && ief <= 1500) ? (30 * 1.05) : (ief > 1500) ? (40 * 1.05) : 0))));
      break;
  }
  return { AMF: (adef + ap), CMF: (cef + cp), IMF: (ief + ip), ap, cp, ip }; // ap: Adult Profit
}