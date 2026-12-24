/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec3, float, vec4, normalize, max, sub, dot, select, smoothstep, step, mix, If, length, mul, add, vec2, fract, abs, clamp, pow } from 'three/tsl';
import { uPix, uO, hL, uMk, uD_s, uTm, uLn_l, uLk, uK_s, uKs, uBo } from '../dane.js';
import { nmap, inn, iu, nrmOf, dune, VO } from './teren.js';
import { mat_ } from './materialy.js';
import { fb } from './szum.js';
import { lavaAt, lavaDir, bb, LO, LS, sunSh, plumeSh, lavaGlow } from './swiatlo.js';
import { sunT, irr, PI } from './atmosfera.js';



export const terenF = /*@__PURE__*/ Fn( ( [ vP, vL ] ) => {

	const P = vec3( vP ).toVar();
	const fp = float( vL.mul( uPix ) ).toVar();
	const nm = vec4( nmap( P.xy ) ).toVar();
	const m = mat_( P, nm, fp ).toVar();
	const v = vec3( normalize( uO.sub( P ) ) ).toVar();
	m.get( 'n' ).assign( normalize( m.get( 'n' ).add( v.mul( max( 0., sub( .12, dot( m.get( 'n' ), v ) ) ) ) ) ) );
	const wl = float( select( inn( P.xy ).greaterThan( .5 ), hL( iu( P.xy ) ), 400. ) ).toVar();
	const wt = float( sub( 1., smoothstep( .2, 2.2, P.z.sub( wl ) ) ).mul( step( 401., wl ) ) ).toVar();
	const un = float( smoothstep( .3, - .5, P.z.sub( wl ) ).mul( step( 401., wl ) ) ).toVar();
	m.get( 'a' ).mulAssign( mix( 1., .42, wt.mul( sub( 1., m.get( 'snow' ) ) ) ) );
	const pd = float( 0. ).toVar();

	If( uMk.greaterThan( .01 ), () => {

		const n0 = vec3( nrmOf( nm ) ).toVar();
		const s0 = float( length( n0.xy ).div( n0.z ) ).toVar();
		pd.assign( smoothstep( .055, .012, s0 ).mul( smoothstep( .55, .64, fb( P.xy.div( 31. ) ).mul( .6 ).add( fb( P.xy.div( 7. ) ).mul( .4 ).mul( sub( 1., smoothstep( .5, 3., fp ) ) ) ).add( mul( .2, smoothstep( .5, 3., fp ) ) ).add( mul( .16, uMk.sub( .6 ) ) ) ) ).mul( smoothstep( .35, .8, uMk ) ).mul( sub( 1., smoothstep( .02, .2, dune( P.xy ) ) ) ) );
		pd.mulAssign( sub( 1., m.get( 'snow' ) ) );
		m.get( 'a' ).mulAssign( mix( 1., .56, uMk.mul( sub( 1., m.get( 'snow' ) ) ).mul( sub( 1., mul( .5, smoothstep( .3, .9, s0 ) ) ) ) ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), m.get( 'a' ).mul( .55 ), pd ) );
		m.get( 'wet' ).assign( max( m.get( 'wet' ), max( pd, mul( .35, uMk ).mul( sub( 1., m.get( 'snow' ) ) ) ) ) );
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), vec3( 0., 0., 1. ), pd.mul( .96 ) ) ) );

	} );

	If( un.greaterThan( 0. ), () => {

		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .16, .155, .13 ).mul( add( .6, mul( .8, uD_s( P.xy.div( 3.1 ), 1. ).a ) ) ), un.mul( .7 ) ) );

	} );

	const lv = vec4( lavaAt( P.xy ) ).toVar();
	const lc = float( smoothstep( .25, .7, lv.x.add( mul( .25, uD_s( P.xy.div( 31. ), 0. ).b.sub( .5 ) ) ) ) ).toVar();
	const em = vec3( 0. ).toVar();
	const R = float( length( P.xy.sub( VO ) ) ).toVar();

	If( lc.greaterThan( 0. ), () => {

		const dr = vec2( lavaDir( P.xy ) ).toVar();
		const sp = float( mix( 1.6, 3.2, lv.y ) ).toVar();
		const t = float( uTm.mul( .05 ) ).toVar();
		const k0 = float( fract( t ) ).toVar(), k1 = float( fract( t.add( .5 ) ) ).toVar();
		const q0 = vec2( P.xy.sub( dr.mul( sp ).mul( 20. ).mul( k0 ) ) ).toVar(), q1 = vec2( P.xy.sub( dr.mul( sp ).mul( 20. ).mul( k1 ) ).add( 17. ) ).toVar();
		const w = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
		const c0 = vec3( uD_s( q0.div( 52. ), 2. ).rgb.mul( 1. ) ).toVar(), c1 = vec3( uD_s( q1.div( 52. ), 2. ).rgb ).toVar(), e0 = vec3( uD_s( q0.div( 11. ), 2. ).rgb ).toVar(), e1 = vec3( uD_s( q1.div( 11. ), 2. ).rgb ).toVar();
		const c = vec3( mix( c0, c1, w ) ).toVar(), e = vec3( mix( e0, e1, w ) ).toVar();
		const cr = float( c.b.mul( .45 ).add( e.b.mul( .25 ) ).add( mul( .30, mix( uD_s( q0.div( 170. ), 2. ).b, uD_s( q1.div( 170. ), 2. ).b, w ) ) ) ).toVar();
		const ed = float( smoothstep( .35, 1., lv.x ) ).toVar();
		const hot = float( lv.z.mul( mix( .72, 1.12, lv.y ) ).mul( mix( .55, 1., ed ) ) ).toVar();
		const crust = float( smoothstep( .42, .80, cr.sub( mul( .05, uMk ) ).add( hot.sub( .80 ).mul( .70 ) ).add( mul( .10, lv.y.sub( .5 ) ) ) ) ).toVar();
		const T = float( mix( .20, 1.0, crust ).mul( hot ) ).toVar();
		T.assign( mix( T, hot.mul( .62 ), smoothstep( 2., 26., fp ).mul( .55 ) ) );
		const Lm = vec3( bb( T ).mul( 1.15 ) ).toVar();
		em.assign( Lm.mul( lc ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .028, .026, .026 ), lc ) );
		const sl = vec2( mix( uD_s( q0.div( 52. ), 2. ).rg, uD_s( q1.div( 52. ), 2. ).rg, w ).mul( 2. ).sub( 1. ).mul( .8 ) ).toVar();
		m.get( 'n' ).assign( normalize( mix( m.get( 'n' ), normalize( vec3( m.get( 'n' ).xy.add( sl.mul( .6 ) ), m.get( 'n' ).z ) ), lc ) ) );
		m.get( 'snow' ).mulAssign( sub( 1., lc ) );

	} );

	If( true, () => {

		const s = float( uLn_l( P.xy.sub( LO ).div( LS ).add( .5 ), 3. ).r ).toVar();
		m.get( 'a' ).mulAssign( mix( 1., .55, clamp( s.mul( 4. ), 0., 1. ) ) );

	} );

	If( R.lessThan( 200. ), () => {

		const t = float( uTm.mul( .03 ) ).toVar(), k0 = float( fract( t ) ).toVar(), w = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
		const u = vec2( P.xy.sub( VO ) ).toVar();
		const dr = vec2( normalize( u.add( vec2( 40., 9. ) ) ) ).toVar();
		const a = float( uD_s( u.sub( dr.mul( k0 ).mul( 34. ) ).div( 70. ), 2. ).b ).toVar(), b = float( uD_s( u.sub( dr.mul( fract( t.add( .5 ) ) ).mul( 34. ) ).add( 9. ).div( 70. ), 2. ).b ).toVar();
		const c = float( mix( a, b, w ) ).toVar();
		const in_ = float( smoothstep( 128., 108., R ) ).toVar();
		em.addAssign( bb( mix( .30, 1.1, smoothstep( .40, .72, c ) ) ).mul( 1.8 ).mul( in_ ).mul( uLk ) );
		m.get( 'a' ).assign( mix( m.get( 'a' ), vec3( .03 ), in_ ) );

	} );

	const ao = float( mix( 1., uK_s( iu( P.xy ) ).r, inn( P.xy ) ) ).toVar();
	const sh = float( sunSh( P.add( vec3( nrmOf( nm ).xy.mul( 6. ), add( 2., vL.mul( .0035 ) ) ) ) ) ).toVar();
	const E = vec3( sunT( P.z ) ).toVar();
	const nl = float( max( dot( m.get( 'n' ), uKs ), 0. ) ).toVar();
	const Es = vec3( E.mul( nl ).mul( sh ) ).toVar();
	const Ek = vec3( irr( P.z ).mul( ao ).mul( add( .62, mul( .38, m.get( 'n' ).z ) ) ).mul( mix( .55, 1., plumeSh( P ) ) ) ).toVar();
	const bn = vec3( E.mul( max( uKs.z, 0. ) ).mul( .5 ).add( irr( P.z ) ).mul( .22 ).mul( sub( 1., ao.mul( .6 ) ) ).mul( mix( vec3( .8, .62, .45 ), vec3( .5 ), smoothstep( 0., - 6000., P.x ) ) ) ).toVar();
	Ek.addAssign( vec3( .017, .024, .036 ).mul( add( .45, mul( .75, max( dot( m.get( 'n' ), vec3( - .35, - .45, .82 ) ), 0. ) ) ) ).mul( ao ).add( lavaGlow( P.xy, P.z ).mul( add( .35, mul( .65, ao ) ) ) ) );

	If( uBo.w.greaterThan( 0. ), () => {

		const bl = vec3( uBo.xyz.sub( P ) ).toVar();
		const b2 = float( dot( bl, bl ) ).toVar();
		Ek.addAssign( vec3( .55, .65, 1. ).mul( uBo.w ).mul( 3.2e6 ).div( b2.add( 1.6e6 ) ).mul( add( .4, mul( .6, max( dot( m.get( 'n' ), normalize( bl ) ), 0. ) ) ) ) );

	} );

	const c = vec3( m.get( 'a' ).div( PI ).mul( Es.add( Ek ).add( bn ) ) ).toVar();

	If( uMk.greaterThan( .01 ), () => {

		const Fw = float( add( .02, mul( .98, pow( sub( 1., clamp( dot( v, m.get( 'n' ) ), 0., 1. ) ), 5. ) ) ) ).toVar();
		c.assign( mix( c, irr( P.z ).mul( .33 ).add( vec3( .003, .004, .006 ) ), Fw.mul( max( pd, mul( .10, uMk ).mul( sub( 1., m.get( 'snow' ) ) ) ) ) ) );

	} );

	If( true, () => {

		const h = vec3( normalize( v.add( uKs ) ) ).toVar();
		const s = float( pow( max( dot( m.get( 'n' ), h ), 0. ), mix( 18., 90., max( wt, m.get( 'wet' ) ) ) ).mul( mix( .012, .20, max( max( wt, m.get( 'wet' ) ), m.get( 'snow' ).mul( .35 ) ) ) ) ).toVar();
		c.addAssign( E.mul( sh ).mul( nl ).mul( s ).mul( .35 ) );

	} );

	If( m.get( 'snow' ).greaterThan( .01 ), () => {

		c.addAssign( m.get( 'snow' ).mul( E ).mul( sh ).mul( pow( max( dot( v.negate(), uKs ), 0. ), 4. ) ).mul( .02 ) );

	} );

	return vec4( c.add( em ), 1. );

}, { vP: 'vec3', vL: 'float', return: 'vec4' } );
