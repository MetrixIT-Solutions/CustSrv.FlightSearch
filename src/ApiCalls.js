/**
 * Copyright (C) Skill Works IT - All Rights Reserved
 * Unauthorized copying of this file, via any medium is strictly prohibited
 * Proprietary and confidential
 * Written by Skill Works IT <contact@skillworksit.com>, Jan 2023
 */

var axios = require('axios');
var config = require('config');

const getUserSsnData = (data, callback) => {
  axios.post(config.apiUserDomain + 'inf365/custs/user/session', data)
    .then((res) => callback(null, res.data)).catch((err) => {callback(err, err?.response?.data || {})});
}

const getItserveData = (data, callback) => {
  axios.post(config.apiUserDomain + 'inf365/custs/itserve/session', data)
    .then((res) => callback(null, res.data)).catch((err) => {callback(err, err?.response?.data || {})});
}

const getCurrencyData = (callback) => {
  axios.post(config.currencyApi + 'USD', {})
  .then((res) => callback(res.data)).catch((err) => {callback({})});
}

const getCurrencyPriceData = (callback) => {
  axios.get(config.getUsdCurrencyPriceDataApi).then((res) =>  callback(res.data)).catch(err => callback({}));
}
const getTboTokenId = (callback) => {
  axios.get(config.getTboToken).then((res) => callback(null, res.data)).catch(err => callback(err, {}));
}

module.exports = {
  getUserSsnData, getItserveData, getCurrencyData, getCurrencyPriceData, getTboTokenId
}
