const { ethers } = require("hardhat")

async function multideploy() {
const owners = ["0xEbC61C48e516440272B076EdBd7671978F4dF210","0xf961361a55A87C84DeDb59BA95de5a0F7BB10582"];
const partes = [70,30];
const requiredApprovals = 2;
const multiSingWallet = await ethers.getContractFactory("MultiSignPaymentWallet");
const wallet = await multiSingWallet.deploy(owners,requiredApprovals,owners,partes);
console.log(wallet.address);

}
multideploy().then(() => process.exit(0)).catch((error) => {
  console.error(error);
  process.exit(1);
});