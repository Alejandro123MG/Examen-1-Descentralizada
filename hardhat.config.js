require("@nomicfoundation/hardhat-toolbox");

require('dotenv').config({path:require('find-config')('.env')});
require("@nomiclabs/hardhat-ethers");
/** @type import('hardhat/config').HardhatUserConfig */

console.log(process.env.Api_URL);
console.log(`0x${process.env.PRIVATE_KEY}`);
module.exports = {
  solidity: "0.8.28",
  defaultNetwork: "sepolia",
  networks: {
    
    sepolia: {
      url: process.env.Api_URL,
      accounts:[`0x${process.env.PRIVATE_KEY}`],
    },
  },
};

