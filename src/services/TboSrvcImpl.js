
/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

const { v4: uuidv4 } = require('uuid');

const SetRes = require('../SetRes');

const setSearchData = (tData, res, inrData, reqBody, callback) => {
  const travelType = reqBody.searchQuery.travelType;
  setResData(tData, res, inrData, reqBody, data => {
    const result = SetRes.responseData(data);;
    callback(travelType == 'Multicity' ? data : result);
  });
}

module.exports = {
  setSearchData
};

const setResData = (tData, resData, inrData, reqBody, cb) => {
  const travelType = reqBody.searchQuery.travelType;
  if (travelType == 'Round Trip') {
    // if (resData.Response.Results[0].length >= 1) {
    //   setRTripData(0, 0, tData, resData, [], [], inrData, reqBody, (res) => {
    //     const resData = { ONEWAY: res.oneWay, RETURN: res.rTrip };
    //     const rtData = finalResData(resData, reqBody.searchQuery);
    //     cb(rtData);
    //   });
    // } else {
      setData(0, tData, resData, [], inrData, reqBody, (res) => {
        const resData = { COMBO: res };
        const rtData = finalResData(resData, reqBody.searchQuery);
        cb(rtData);
      });
    // }
  } else if (travelType == 'Multicity') {
    setData(0, tData, resData, [], inrData, reqBody, (res) => {
      cb(res);
    });
  } else {
    setData(0, tData, resData, [], inrData, reqBody, (res) => {
      const oData = finalResData({ ONEWAY: res }, reqBody.searchQuery);
      cb(oData);
    });
  }
}

const finalResData = (data, reqBody) => {
  return {
    gdsProvider: '',
    consolidator: 'gds4',
    cabinClass: reqBody.cabinClass,
    paxInfo: reqBody.paxInfo,
    routeType: reqBody.travelType,
    ...data
  };
}

const setData = (i, tData, resData, result, inrData, reqBody, cb) => {
  const resultData = resData.Response.Results[0];
  if (resultData.length > 500 && i < 500) {
    setFlightsData(resData.Response, resultData[i], [], inrData, reqBody, tData, (resObj) => {
      resObj.length && result.push(...resObj);
      setData(i + 1, tData, resData, result, inrData, reqBody, cb);
    });
  } else if(resultData.length <= 500 && i < resultData.length){
    setFlightsData(resData.Response, resultData[i], [], inrData, reqBody, tData, (resObj) => {
      resObj.length && result.push(...resObj);
      setData(i + 1, tData, resData, result, inrData, reqBody, cb);
    });
  } else {
    cb(result);
  }
}

const setFlightsData = (totalRes, resData, result, inrData, reqBody, tData, callback) => {
  const travelType = reqBody.searchQuery && reqBody.searchQuery.travelType
  if (travelType == 'Round Trip') {
    const oneWay = resData && resData.Segments && resData.Segments.length && resData.Segments[0];
    const returnD = resData && resData.Segments && resData.Segments.length && resData.Segments[1];
    const returnData = returnD.map((item) => ({ ...item, isRs: true }));
    const flightSegmentsData = [...oneWay, ...returnData];
    setFlightSegmentData(0, totalRes, reqBody, resData, flightSegmentsData, [], '', (resObj) => {
      const data = setTotalPriceData(resData, inrData, flightSegmentsData, reqBody, tData);
      result.push({ sInfo: resObj.result, routeID: resObj.routeID, totalPriceInfo: [data], gdsProvider: '', consolidator: 'gds4'});
      callback(result);
    });
  } else {
    const segmentsData = resData.Segments[0];
    setFlightSegmentData(0, totalRes, reqBody, resData, segmentsData, [], '', (resObj) => {
      const data = setTotalPriceData(resData, inrData, segmentsData, reqBody, tData);
      result.push({ sInfo: resObj.result, routeID: resObj.routeID, totalPriceInfo: [data], gdsProvider: '', consolidator: 'gds4'});
      callback(result)
    });
  }
}

// const setRTripData = (i, j, tData, resData, oneWay, rTrip, inrData, reqBody, cb) => {
//   const onwardD = resData.Response.Results[0];
//   const returnD = resData.Response.Results[1];
//   if (i < onwardD.length) {
//     roundTripData(onwardD[i], [], inrData, reqBody, tData, (resObj) => {
//       oneWay.push(...resObj);
//       setRTripData(i + 1, j, tData, resData, oneWay, rTrip, inrData, reqBody, cb)
//     })
//   } else if (j < returnD.length) {
//     roundTripData(returnD[j], [], inrData, reqBody, tData, (resObj) => {
//       rTrip.push(...resObj);
//       setRTripData(i, j + 1, tData, resData, oneWay, rTrip, inrData, reqBody, cb)
//     })
//   } else {
//     cb({ oneWay, rTrip });
//   }
// }

// const roundTripData = (resData, result, inrData, reqBody, tData, callback) => {
//   const segmentsData = resData.Segments[0];
//   setFlightSegmentData(0, reqBody, resData, segmentsData, [], '', (resObj) => {
//     const data = setTotalPriceData(resData, inrData, segmentsData, reqBody, tData);
//     result.push({ sInfo: resObj.result, routeID: resObj.routeID, totalPriceInfo: [data], gdsProvider: '', consolidator: 'gds4' });
//     callback(result)
//   })
// }

const setFlightSegmentData = (i, totalRes, reqBody, resData, flightSegmentsData, result, routeID, callback) => {
  if (i < flightSegmentsData.length) {
    const flightSegment = flightSegmentsData[i];
    const setData = setSegmentData(totalRes, reqBody, resData, flightSegment);
    result.push(setData);
    routeID = routeID + setData.fD.fNum + setData.dInfo.code + setData.aInfo.code;
    setFlightSegmentData(i + 1, totalRes, reqBody, resData, flightSegmentsData, result, routeID, callback)
  } else {
    callback({ result, routeID });
  }
}

const setSegmentData = (totalRes, reqBody, resData, flightSegment) => {
  const origin = flightSegment.Origin;
  const destination = flightSegment.Destination;
  const airline = flightSegment.Airline;
  return {
    id: resData.ResultIndex,
    ConversationId: totalRes.TraceId,
    fD: { aInfo: { name: airline.AirlineName, code: airline.AirlineCode, isLcc: resData.IsLCC ? resData.IsLCC : false }, fNum: airline.FlightNumber },
    eType: '',
    stops: flightSegment.StopQuantity ? flightSegment.StopQuantity : 0,
    tDuration: flightSegment.Duration ? flightSegment.Duration : 0,
    duration: flightSegment.duration ? flightSegment.duration : 0, so: [],
    aInfo: { code: destination.Airport.AirportCode, name: destination.Airport.CityName, city: destination.Airport.CityName, cityCode: destination.Airport.CityCode },
    dInfo: { code: origin.Airport.AirportCode, name: origin.Airport.CityName, city: origin.Airport.CityName, cityCode: origin.Airport.CityCode },
    dDtStr: origin.DepTime,
    aDtStr: destination.ArrTime,
    oB: airline.OperatingCarrier ? { code: airline.OperatingCarrier, name: '' } : {},
    marketingInfo: { code: airline.AirlineCode, name: airline.AirlineName },
    loTime: 0, iand: flightSegment.iand ? flightSegment.iand : '', sNum: flightSegment.sN ? flightSegment.sN : '',
    isRs: flightSegment.isRs ? true : false,
    ssrInfo: flightSegment.ssrInfo ? flightSegment.ssrInfo : {},
    noOfSeats: flightSegment.NoOfSeatAvailable,
    totalTravelDuration: 0,
    bkgClass: '',
    cabinClass: reqBody.searchQuery.cabinClass,
    brandName: '',
    brandId: '',
    consolidator: 'gds4',
    baggageAllowance: [],
    baggageDesc1: '', baggageDesc2: '',
    longLayOverFlight: false
  }
}

const setTotalPriceData = (resData, inrData, segmentsData, reqBody, tData) => {
  const routeInfos = reqBody.searchQuery.routeInfos
  const cabinClass = reqBody.searchQuery && reqBody.searchQuery.cabinClass;
  const fares = resData.FareBreakdown && resData.FareBreakdown.length ? resData.FareBreakdown : [];
  const adultInfo = fares.length > 1 ? fares.filter(item => item.PassengerType == 1) : fares;
  const childInfo = fares.length > 1 ? fares.filter(item => item.PassengerType == 2) : [];
  const inFantInfo = fares.length > 1 ? fares.filter(item => item.PassengerType == 3) : [];

  const adultData = adultInfo && adultInfo.length > 0 ? adultInfo[0] : {};
  const childData = childInfo && childInfo.length > 0 ? childInfo[0] : {};
  const inFantData = inFantInfo && inFantInfo.length > 0 ? inFantInfo[0] : {};
  const trvlBsfr = setTrvlsBsFrs(resData.Fare, adultData, childData, inFantData, cabinClass, inrData, tData);

  //---Adult
  // const ATAF = adultData.Tax ? parseFloat(((adultData.Tax / adultData.PassengerCount) / inrData).toFixed(2)) : 0;
  // const adDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (trvlBsfr.ap > 10 ? trvlBsfr.ap * tData.dp : 10 * tData.dp) : (trvlBsfr.ap > 10 ? trvlBsfr.ap * 0.25 : (2.5 + (Math.floor(Math.random() * 99) / 100)))) : (trvlBsfr.ap > 10 ? trvlBsfr.ap * 0.85 : (8.5 + (Math.floor(Math.random() * 99)/100)));
  // const adDifferenceAmount = parseFloat(adDifference.toFixed(2));
  // const ABF = parseFloat(((adultData.BaseFare / adultData.PassengerCount) / inrData).toFixed(2)) + parseFloat(adDifferenceAmount);
  // const ATMF = trvlBsfr.AMF + parseFloat(ATAF);

  //---Child
  // const CTAF = childData.Tax ? parseFloat(((childData.Tax / childData.PassengerCount) / inrData).toFixed(2)) : 0;
  // const cdDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (trvlBsfr.cp > 10 ? trvlBsfr.cp * tData.dp : 10 * tData.dp) : (trvlBsfr.cp > 10 ? trvlBsfr.cp * 0.25 : (2.5 + (Math.floor(Math.random() * 99) / 100)))) : (trvlBsfr.cp > 10 ? trvlBsfr.cp * 0.85 : (8.5 + (Math.floor(Math.random() * 99)/100)));
  // const cdDifferenceAmount = parseFloat(cdDifference.toFixed(2));
  // const CBF = childData.BaseFare ? parseFloat(((childData.BaseFare / childData.PassengerCount) / inrData).toFixed(2)) + parseFloat(cdDifferenceAmount) : 0;
  // const CTMF = trvlBsfr.CMF + parseFloat(CTAF);

  //---Infant
  // const ITAF = inFantData.Tax ? parseFloat(((inFantData.Tax / inFantData.PassengerCount) / inrData).toFixed(2)) : 0;
  // const ifDifference = tData.uid ? (tData.uid !== 'itserve_admin' ? (trvlBsfr.ip > 10 ? trvlBsfr.ip * tData.dp : 10 * tData.dp) : (trvlBsfr.ip > 10 ? trvlBsfr.ip * 0.25 : (2.5 + (Math.floor(Math.random() * 99) / 100)))) : (trvlBsfr.ip > 10 ? trvlBsfr.ip * 0.85 : (8.5 + (Math.floor(Math.random() * 99)/100)));
  // const ifDifferenceAmount = parseFloat(ifDifference.toFixed(2));
  // const IBF = inFantData.BaseFare ? parseFloat(((inFantData.BaseFare / inFantData.PassengerCount) / inrData).toFixed(2)) + parseFloat(ifDifferenceAmount) : 0;
  // const ITMF = trvlBsfr.IMF + parseFloat(ITAF);

  const baggageAllowance = {};
  const code = routeInfos[0].fromCityOrAirport.code + '-' + routeInfos[0].toCityOrAirport.code;
  const baggageData = segmentsData[0].Baggage ||  segmentsData[0].CabinBaggage ? [
    { noOfPieces: segmentsData[0].Baggage, description1: segmentsData[0].Baggage, description2: '', type: 'CHECKIN' },
    { noOfPieces: segmentsData[0].CabinBaggage, description1: segmentsData[0].CabinBaggage, description2: '', type: 'CARRYON' }
  ] : [];
  baggageAllowance[code] = baggageData;
  return {
    id: uuidv4(),
    fIdentifier: '',
    brandFareAttributeId: '',
    brandName: '',
    fareAttribute: {
      brandName: '',
      brandFareAttributeId: '',
      id: '',
      cabinId: '',
      nonBrandedFare: '',
      aFare: {
        BeforeExchangePenaltyAllowed: false,
        BeforeExchangePenalty: 0,
        BeforeRefundPenaltyAllowed: false,
        BeforeRefundPenalty: 0,
        CurrencyCode: adultData.Currency
      },
    },
    fDetail: {
      ADInfo: {
        cabinClass, baggageAllowance, adultData,
        frC: trvlBsfr.afrC
      },
      CHInfo: childData.BaseFare ? { cabinClass, baggageAllowance, childData, frC: trvlBsfr.cfrC } : {},
      IFInfo: inFantData.BaseFare ? { cabinClass, baggageAllowance, inFantData, frC: trvlBsfr.ifrC } : {}
    }
  };
}

const setTrvlsBsFrs = (fare, aFare, cFare, iFare, cabin, inrData, tData) => {
  const childPsngrC = cFare && cFare.PassengerCount ? cFare.PassengerCount : 0;
  const ocPerPax = fare.OtherCharges ? Math.ceil((fare.OtherCharges * 100) / (aFare.PassengerCount + childPsngrC)) / 100 : 0;
  const trxFee = fare.TransactionFee ? Math.ceil((fare.TransactionFee * 100) / (aFare.PassengerCount + childPsngrC)) / 100 : 0;
  const AMT = aFare.Tax ? Math.ceil(((aFare.Tax * 100) / aFare.PassengerCount)) / 100 : 0;
  const AMF = Math.ceil(((aFare.BaseFare + aFare.SupplierReissueCharges + (ocPerPax * aFare.PassengerCount) + (trxFee * aFare.PassengerCount)) / aFare.PassengerCount) * 100) / 100;
  const ATMF = AMF + AMT;
  const atotalSum = ATMF * aFare.PassengerCount;

  const CMT = cFare.PassengerCount ? Math.ceil(((cFare.Tax * 100) / cFare.PassengerCount)) / 100 : 0;
  const CMF = cFare.PassengerCount ? Math.ceil(((cFare.BaseFare + cFare.SupplierReissueCharges + (ocPerPax * cFare.PassengerCount) + (trxFee * cFare.PassengerCount)) / cFare.PassengerCount) * 100) / 100 : 0;
  const CTMF = CMF + CMT;
  const ctotalSum = CTMF * cFare.PassengerCount;

  const IMT = iFare.PassengerCount ? Math.ceil(((iFare.Tax * 100) / iFare.PassengerCount)) / 100 : 0;
  const IMF = iFare.PassengerCount ? Math.ceil(((iFare.BaseFare + iFare.SupplierReissueCharges + (ocPerPax * iFare.PassengerCount) + (trxFee * iFare.PassengerCount)) / iFare.PassengerCount) * 100) / 100 : 0;
  const ITMF = IMF + IMT;
  const itotalSum = ITMF * iFare.PassengerCount;

  const publishedFare = atotalSum + ctotalSum + itotalSum;
  const profit = publishedFare - fare.OfferedFare;
  const pPerPax = profit ? Math.ceil((profit * 100) / (aFare.PassengerCount + cFare.PassengerCount)) / 100 : 10; // Round Up

  // Offered Profit Per Pax
  const AF = tData.uid ? (tData.uid !== 'itserve_admin' ? (pPerPax > 10 ? Math.ceil(pPerPax * tData.dp * 100) / 100 : 10 * tData.dp) : (pPerPax > 10 ? Math.ceil(pPerPax * 25) / 100 : 2.5)) : (pPerPax > 10 ? Math.ceil(pPerPax * 85) / 100 : 8.5);
  const discAmt = pPerPax - AF;

  const ATF = ATMF - discAmt;
  const ABF = AMF - discAmt;
  const CTF = CTMF - discAmt;
  const CBF = CMF - discAmt;

  const afrC = { TF: Math.ceil((ATF / inrData) * 100) / 100, BF: Math.ceil((ABF / inrData) * 100) / 100, TAF: Math.ceil((AMT / inrData) * 100) / 100, MF: Math.ceil((AMF / inrData) * 100) / 100, MT: Math.ceil((AMT / inrData) * 100) / 100, TMF: Math.ceil((ATMF / inrData) * 100) / 100, AF: Math.ceil((AF / inrData) * 100) / 100, NF: Math.ceil((fare.OfferedFare / inrData) * 100) / 100 };
  const cfrC = { TF: Math.ceil((CTF / inrData) * 100) / 100, BF: Math.ceil((CBF / inrData) * 100) / 100, TAF: Math.ceil((CMT / inrData) * 100) / 100, MF: Math.ceil((CMF / inrData) * 100) / 100, MT: Math.ceil((CMT / inrData) * 100) / 100, TMF: Math.ceil((CTMF / inrData) * 100) / 100, AF: Math.ceil((AF / inrData) * 100) / 100 };
  const ifrC = { TF: Math.ceil((ITMF / inrData) * 100) / 100, BF: Math.ceil((IMF / inrData) * 100) / 100, TAF: Math.ceil((IMT / inrData) * 100) / 100, MF: Math.ceil((IMF / inrData) * 100) / 100, MT: Math.ceil((IMT / inrData) * 100) / 100, TMF: Math.ceil((ITMF / inrData) * 100) / 100, AF: 0 };

  return { afrC, cfrC, ifrC };

  // const adef = aFare.BaseFare ? parseFloat(((aFare.BaseFare / aFare.PassengerCount) / inrData).toFixed(2)) : 0;
  // const cef = cFare.BaseFare ? parseFloat(((cFare.BaseFare / cFare.PassengerCount) / inrData).toFixed(2)) : 0;
  // const ief = iFare.BaseFare ? parseFloat(((iFare.BaseFare / iFare.PassengerCount) / inrData).toFixed(2)) : 0;
  // let ap = 0, cp = 0, ip = 0;
  // switch (cabin) {
  //   case 'ECONOMY':
  //     ap = (adef > 0 && adef <= 100) ? (6 * 1.05) : ((adef > 100 && adef <= 300) ? (11 * 1.05) : ((adef > 300 && adef <= 500) ? (15 * 1.05) : ((adef > 500 && adef <= 1000) ? (21 * 1.05) : ((adef > 1000 && adef <= 1500) ? (30 * 1.05) : (adef > 1500) ? (40 * 1.05) : 0))));
  //     cp = (cef > 0 && cef <= 100) ? (6 * 1.05) : ((cef > 100 && cef <= 300) ? (11 * 1.05) : ((cef > 300 && cef <= 500) ? (15 * 1.05) : ((cef > 500 && cef <= 1000) ? (21 * 1.05) : ((cef > 1000 && cef <= 1500) ? (30 * 1.05) : (cef > 1500) ? (40 * 1.05) : 0))));
  //     ip = (ief > 0 && ief <= 100) ? (6 * 1.05) : ((ief > 100 && ief <= 300) ? (11 * 1.05) : ((ief > 300 && ief <= 500) ? (15 * 1.05) : ((ief > 500 && ief <= 1000) ? (21 * 1.05) : ((ief > 1000 && ief <= 1500) ? (30 * 1.05) : (ief > 1500) ? (40 * 1.05) : 0))));
  //     break;
  //   case 'BUSINESS':
  //     ap = (adef > 0 && adef <= 500) ? (20 * 1.05) : ((adef > 500 && adef <= 1000) ? (30 * 1.05) : ((adef > 1000 && adef <= 1500) ? (40 * 1.05) : ((adef > 1500 && adef <= 2000) ? (70 * 1.05) : ((adef > 2000 && adef <= 3000) ? (90 * 1.05) : (adef > 3000) ? (120 * 1.05) : 0))));
  //     cp = (cef > 0 && cef <= 500) ? (20 * 1.05) : ((cef > 500 && cef <= 1000) ? (30 * 1.05) : ((cef > 1000 && cef <= 1500) ? (40 * 1.05) : ((cef > 1500 && cef <= 2000) ? (70 * 1.05) : ((cef > 2000 && cef <= 3000) ? (90 * 1.05) : (cef > 3000) ? (120 * 1.05) : 0))));
  //     ip = (ief > 0 && ief <= 500) ? (20 * 1.05) : ((ief > 500 && ief <= 1000) ? (30 * 1.05) : ((ief > 1000 && ief <= 1500) ? (40 * 1.05) : ((ief > 1500 && ief <= 2000) ? (70 * 1.05) : ((ief > 2000 && ief <= 3000) ? (90 * 1.05) : (ief > 3000) ? (120 * 1.05) : 0))));
  //     break;
  //   case 'FIRST':
  //     ap = (adef > 0 && adef <= 1000) ? (30 * 1.05) : ((adef > 1000 && adef <= 2000) ? (60 * 1.05) : ((adef > 2000 && adef <= 3000) ? (90 * 1.05) : ((adef > 3000 && adef <= 4000) ? (120 * 1.05) : (adef > 4000) ? (150 * 1.05) : 0)));
  //     cp = (cef > 0 && cef <= 1000) ? (30 * 1.05) : ((cef > 1000 && cef <= 2000) ? (60 * 1.05) : ((cef > 2000 && cef <= 3000) ? (90 * 1.05) : ((cef > 3000 && cef <= 4000) ? (120 * 1.05) : (cef > 4000) ? (150 * 1.05) : 0)));
  //     ip = (ief > 0 && ief <= 1000) ? (30 * 1.05) : ((ief > 1000 && ief <= 2000) ? (60 * 1.05) : ((ief > 2000 && ief <= 3000) ? (90 * 1.05) : ((ief > 3000 && ief <= 4000) ? (120 * 1.05) : (ief > 4000) ? (150 * 1.05) : 0)));
  //     break;
  //   case 'PREMIUM ECONOMY':
  //     ap = (adef > 0 && adef <= 300) ? (12 * 1.05) : ((adef > 300 && adef <= 500) ? (22 * 1.05) : ((adef > 500 && adef <= 1000) ? (30 * 1.05) : ((adef > 1000 && adef <= 1500) ? (42 * 1.05) : ((adef > 1500 && adef <= 2000) ? (60 * 1.05) : (adef > 2000) ? (80 * 1.05) : 0))));
  //     cp = (cef > 0 && cef <= 300) ? (12 * 1.05) : ((cef > 300 && cef <= 500) ? (22 * 1.05) : ((cef > 500 && cef <= 1000) ? (30 * 1.05) : ((cef > 1000 && cef <= 1500) ? (42 * 1.05) : ((cef > 1500 && cef <= 2000) ? (60 * 1.05) : (cef > 2000) ? (80 * 1.05) : 0))));
  //     ip = (ief > 0 && ief <= 300) ? (12 * 1.05) : ((ief > 300 && ief <= 500) ? (22 * 1.05) : ((ief > 500 && ief <= 1000) ? (30 * 1.05) : ((ief > 1000 && ief <= 1500) ? (42 * 1.05) : ((ief > 1500 && ief <= 2000) ? (60 * 1.05) : (ief > 2000) ? (80 * 1.05) : 0))));
  //     break;
  //   default:
  //     ap = (adef > 0 && adef <= 100) ? (6 * 1.05) : ((adef > 100 && adef <= 300) ? (11 * 1.05) : ((adef > 300 && adef <= 500) ? (15 * 1.05) : ((adef > 500 && adef <= 1000) ? (21 * 1.05) : ((adef > 1000 && adef <= 1500) ? (30 * 1.05) : (adef > 1500) ? (40 * 1.05) : 0))));
  //     cp = (cef > 0 && cef <= 100) ? (6 * 1.05) : ((cef > 100 && cef <= 300) ? (11 * 1.05) : ((cef > 300 && cef <= 500) ? (15 * 1.05) : ((cef > 500 && cef <= 1000) ? (21 * 1.05) : ((cef > 1000 && cef <= 1500) ? (30 * 1.05) : (cef > 1500) ? (40 * 1.05) : 0))));
  //     ip = (ief > 0 && ief <= 100) ? (6 * 1.05) : ((ief > 100 && ief <= 300) ? (11 * 1.05) : ((ief > 300 && ief <= 500) ? (15 * 1.05) : ((ief > 500 && ief <= 1000) ? (21 * 1.05) : ((ief > 1000 && ief <= 1500) ? (30 * 1.05) : (ief > 1500) ? (40 * 1.05) : 0))));
  //     break;
  // }
  // return { AMF: (adef + ap), CMF: (cef + cp), IMF: (ief + ip), ap, cp, ip }; // ap: Adult Profit
}