
/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const SetRes = require('../SetRes');
var config = require('config');

const setData = (tData, res, reqBody, code, callback) => {
  setResData(tData, res, reqBody, code, data => {
    const result = SetRes.responseData(data);
    callback(result);
  });
}

module.exports = { setData };

const setResData = (tData, data, reqBody, code, cb) => {
  const travelType = reqBody.searchQuery.travelType;
  if (travelType == 'Multicity') {
    const airport = data[code];
    setTripData(tData, airport, reqBody, 0, [], (resObj) => {
      cb(resObj);
    });
  } else if (travelType == 'Round Trip') {
    setRoundTripData(tData, data, reqBody, 0, [], rTripData => {
      const resData = {COMBO: rTripData};
      const rtData = finalResData(resData, reqBody.searchQuery);
      cb(rtData);
    });
  } else {
    const routeInfos = reqBody.searchQuery.routeInfos;
    const code1 = routeInfos[0].fromCityOrAirport.code + '-' + routeInfos[0].toCityOrAirport.code
    const airport = data[code1];
    setTripData(tData, airport, reqBody, 0, [], (resObj) => {
      const oData = finalResData({ ONEWAY: resObj }, reqBody.searchQuery);
      cb(oData);
    });
  }
}
const finalResData = (data, reqBody) => {
  return {
    gdsProvider: '',
    consolidator: 'gds1',
    cabinClass: reqBody.cabinClass,
    paxInfo: reqBody.paxInfo,
    routeType: reqBody.routeType,
    ...data
  };
}

const setRoundTripData = (tData, data, reqBody, i, result, callback) => {
  const airport = data.FlightItinerary;
  let groupedData = {sInfo: [], totalPriceInfo: [], gdsProvider: '', consolidator: 'gds1'};
  if (airport && airport.length > 0 && i < airport.length) {
    const data1 = airport[i];
    const cityPairsData = data1.Citypairs[0].FlightSegment.map((item)=> ({...item, isRs: false}));
    const cityPairsData1 = data1.Citypairs[1].FlightSegment.map((item =>({ ...item, isRs: true})))
    const  totalData = [...cityPairsData, ...cityPairsData1];
    const data3 = {FlightSegment: totalData, Duration: data1.Citypairs[0].Duration +  data1.Citypairs[1].Duration}
    setFlightSegmentData(data3, data1, 0, [], '', (resObj) => {
      resObj.result.length > 0 && resObj.result.forEach((item, index) => {  
        const data = {...item};
        groupedData['sInfo'].push(data);
      });
      groupedData['routeID'] = resObj.routeID;
    });

    setPricingData(tData, data1, reqBody,  0, [], (resObj1) => {
      resObj1.length > 0 && resObj1.forEach((item, index) => {
        groupedData['totalPriceInfo'].push(item);
      });
    });
    groupedData['brandAttributes'] = data1.BrandAttributes;

    result.push(groupedData);

    setRoundTripData(tData, data, reqBody, i + 1, result, callback);
  } else {
    callback(result);
  }
}

const setTripData = (tData, airport, reqBody, i, result, callback) => {
  let groupedData = {sInfo: [], totalPriceInfo: [], gdsProvider: '', consolidator: 'gds1'};
  if (airport && airport.length > 0 && i < airport.length) {
    const data1 = airport[i];
    setCityPairsData(data1, 0, [], '', (resObj) => {
      resObj.result.length > 0 && resObj.result.forEach((item, index) => groupedData['sInfo'].push(item));
      setPricingData(tData, data1, reqBody,  0, [], (resObj1) => {
        resObj1.length > 0 && resObj1.forEach((item, index) => groupedData['totalPriceInfo'].push(item));
      });
      groupedData['brandAttributes'] = data1.BrandAttributes;
      groupedData['routeID'] = resObj.routeID;
    });

    result.push(groupedData)
    setTripData(tData, airport, reqBody, i + 1, result, callback);
  } else {
    callback(result);
  }
}

const setCityPairsData = (data1, i, result, routeID, callback) => {
  if (i < data1.Citypairs.length) {
    const cityPairsData = data1.Citypairs[i];
    setFlightSegmentData(cityPairsData,  data1, 0, [], '', (resObj) => {
      result.push(...resObj.result);
      routeID = resObj.routeID;
      setCityPairsData(data1, i + 1, result, routeID, callback);
    })
  } else {
    callback({result, routeID})
  }
}

const setFlightSegmentData = (cityPairsData, airport, i, result, routeID, callback) => {
  if (i < cityPairsData.FlightSegment.length) {
    const flightSegment = cityPairsData.FlightSegment[i];
    const setData = setSegmentData(flightSegment, cityPairsData, airport);
    result.push(setData);
    routeID = routeID + setData.fD.fNum + setData.dInfo.code + setData.aInfo.code;
    setFlightSegmentData(cityPairsData, airport, i + 1, result, routeID, callback);
  } else {
    callback({result, routeID});
  }
}

const setSegmentData = (flightSegment, cityPairsData, airport) => {
  const itrMdtStops = flightSegment.IntermediateStops.length > 0 ? flightSegment.IntermediateStops.map(it => it.locationCode) : [];
  return {
    id: airport.ItineraryId,
    fD: { aInfo: { name: airport.ValidatingCarrierName, code: airport.ValidatingCarrierCode, isLcc: '' }, fNum: flightSegment.FlightNumber },
    eType: flightSegment.AirEquipmentType,
    stops: flightSegment.NoOfStops,
    itrMdtStops,
    tDuration: flightSegment.DurationInMinutes,
    duration: flightSegment.Duration, so: [],
    aInfo: { code: flightSegment.ArrivalLocationCode, name: flightSegment.DestinationAirportName, city: flightSegment.DestinationAirportName, cityCode: flightSegment.ArrivalLocationCode },
    dInfo: { code: flightSegment.DepartureLocationCode, name: flightSegment.DepartureDisplayName, city: flightSegment.DepartureDisplayName, cityCode: flightSegment.DepartureLocationCode },
    dDtStr: flightSegment.DepartureDateTime,
    aDtStr: flightSegment.ArrivalDateTime,
    oB: flightSegment.OperatingAirline ? { code: flightSegment.OperatingAirline, name: flightSegment.OperatingAirlineName } : {},
    marketingInfo: { code: flightSegment.MarketingAirline, name: flightSegment.MarketingAirlineName },
    loTime: flightSegment.LayoverTime, iand: flightSegment.iand ? flightSegment.iand : '', sNum: flightSegment.sN ? flightSegment.sN : '',
    isRs: flightSegment.isRs ? true : false,
    ssrInfo: flightSegment.ssrInfo ? flightSegment.ssrInfo : {},
    noOfSeats: flightSegment.NoOfSeats,
    totalTravelDuration: cityPairsData.Duration,
    bkgClass: flightSegment.BookingClass,
    cabinClass: flightSegment.CabinClass,
    brandName: flightSegment.BrandName,
    brandId: flightSegment.BrandId,
    baggageAllowance: flightSegment.baggageAllowance,
    baggageDesc1: flightSegment.baggageDesc1, baggageDesc2: flightSegment.baggageDesc2,
    longLayOverFlight: flightSegment.LongLayOverFlight
  }
}

const setPricingData = (tData, data1, reqBody, i, result, callback) => {
  if (i < data1.brandFares.length) {
    const data = data1.brandFares[i];
    const data2 = setTotalPriceData(tData, data, reqBody);
    result.push(data2);
    setPricingData(tData, data1, reqBody, i + 1, result, callback)
  } else {
    callback(result)
  }
}

const setTotalPriceData = (tData, brandFares, reqBody) => {
  const cabinClass = reqBody.searchQuery.cabinClass;
  const travelType = reqBody.searchQuery.travelType;
  const routeInfos = reqBody.searchQuery.routeInfos;
  const fromCity = routeInfos && routeInfos.length && routeInfos[0].fromAirportCountry;
  const pdp = (cabinClass == 'BUSINESS' && travelType != 'Multicity' && fromCity == 'United States') ? 6 : 0; // Price Drop Protection

  const adultInfo = brandFares.Fares.filter(item5 => item5.PaxType === 'ADT');
  const childInfo = brandFares.Fares.filter(item5 => item5.PaxType === 'CHD');
  const inFantInfo = brandFares.Fares.filter(item5 => item5.PaxType === 'INF');
  const adultData = adultInfo && adultInfo.length > 0 ? adultInfo[0] : {};
  const childData = childInfo && childInfo.length > 0 ? childInfo[0] : {};
  const inFantData = inFantInfo && inFantInfo.length > 0 ? inFantInfo[0] : {};

  const AMF = (adultData.marketFare >= adultData.TravellerBaseFare ? adultData.marketFare : adultData.TravellerBaseFare) + pdp;
  const AMT = (adultData.MarketTaxes >= adultData.TravellerTaxes ? adultData.MarketTaxes : adultData.TravellerTaxes);
  const ATMF = AMF + AMT;
  const adultDifference = ATMF - (adultData.BaseFare + adultData.Taxes + pdp);
  const adDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (adultDifference > 10 ? adultDifference * tData.dp : (10 * tData.dp + (Math.floor(Math.random() * 99)/100))) : (adultDifference > 10 ? adultDifference * config.aPer : (config.aAmt + (Math.floor(Math.random() * 99)/100)))) : (adultDifference > 10 ? adultDifference * config.rPer : (config.rAmt + (Math.floor(Math.random() * 99)/100)));
  const adDifferenceAmount = parseFloat(adDifference.toFixed(2));
  const adultTotalBaseFare = adultData.BaseFare + pdp;
  const adultBaseFare = adultTotalBaseFare + adDifferenceAmount;
  const adultTaxes = AMT >= adultData.Taxes ? AMT : adultData.Taxes;
  const adultTotal = adultBaseFare + adultTaxes;
  // -------child
  const CMF = (childData.marketFare >= childData.TravellerBaseFare ? childData.marketFare : childData.TravellerBaseFare) + pdp;
  const CMT = (childData.MarketTaxes >= childData.TravellerTaxes ? childData.MarketTaxes : childData.TravellerTaxes);
  const CTMF = CMF + CMT;
  const childDifference = CTMF - (childData.BaseFare + childData.Taxes + pdp);
  const cdDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (childDifference > 10 ? childDifference * tData.dp : (10 * tData.dp + (Math.floor(Math.random() * 99)/100))) : (childDifference > 10 ? childDifference * config.aPer : (config.aAmt + (Math.floor(Math.random() * 99)/100)))) : (childDifference > 10 ? childDifference * config.rPer : (config.rAmt + (Math.floor(Math.random() * 99)/100)));
  const cdDifferenceAmount = parseFloat(cdDifference.toFixed(2));
  const childTotalBaseFare = childData.BaseFare + pdp;
  const childBaseFare = childTotalBaseFare + cdDifferenceAmount;
  const childTaxes = CMT >= childData.Taxes ? CMT : childData.Taxes;
  const childTotal = childBaseFare + childTaxes;
  // -------infant
  const IMF = (inFantData.marketFare >= inFantData.TravellerBaseFare ? inFantData.marketFare : inFantData.TravellerBaseFare) + pdp;
  const IMT = (inFantData.MarketTaxes >= inFantData.TravellerTaxes ? inFantData.MarketTaxes : inFantData.TravellerTaxes);
  const ITMF = IMF + IMT;
  const infantDifference = ITMF - (inFantData.BaseFare + inFantData.Taxes + pdp);
  const ifDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (infantDifference > 10 ? infantDifference * tData.dp : (10 * tData.dp + (Math.floor(Math.random() * 99)/100))) : (infantDifference > 10 ? infantDifference * config.aPer : (config.aAmt + (Math.floor(Math.random() * 99)/100)))) : (infantDifference > 10 ? infantDifference * config.rPer : (config.rAmt + (Math.floor(Math.random() * 99)/100)));
  const ifDifferenceAmount = parseFloat(ifDifference.toFixed(2));
  const infantTotalBaseFare = inFantData.BaseFare + pdp;
  const infantBaseFare = infantTotalBaseFare + ifDifferenceAmount;
  const infantTaxes = IMT >= inFantData.Taxes ? IMT : inFantData.Taxes;
  const infantTotal = infantBaseFare + infantTaxes;

  return {
    id: brandFares.FareId,
    brandFareAttributeId: brandFares.brandFareAttributeId,
    brandName: brandFares.BrandName,
    fareAttribute: {brandName: brandFares.BrandName, brandFareAttributeId: brandFares.brandFareAttributeId, id: brandFares.FareId, cabinId: brandFares.CabinId, nonBrandedFare: brandFares.nonBrandedFare, aFare: adultData, cFare: childData, ifFare: inFantData},
    fDetail: {
      ADInfo: { frC: { TF: adultTotal, BF: adultBaseFare, TAF: adultTaxes, MF: AMF, MT: AMT, TMF: ATMF, AF: adDifferenceAmount, NF: adultData.BaseFare + adultData.Taxes}, cabinClass: reqBody.searchQuery.cabinClass, baggageAllowance: adultData.baggageAllowance },
      CHInfo: childData.PaxType ? { frC: { TF: childTotal, BF: childBaseFare, TAF: childTaxes, MF: CMF, MT: CMT, TMF: CTMF, AF: cdDifferenceAmount}, cabinClass: reqBody.searchQuery.cabinClass, baggageAllowance: childData.baggageAllowance } : {},
      IFInfo: inFantData.PaxType ? { frC: { TF: infantTotal, BF: infantBaseFare, TAF: infantTaxes, MF: IMF, MT: IMT, TMF: ITMF, AF: ifDifferenceAmount}, cabinClass: reqBody.searchQuery.cabinClass, baggageAllowance: inFantData.baggageAllowance } : {}
    }
  }
}